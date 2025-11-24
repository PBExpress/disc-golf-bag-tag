const express = require('express');
const { openDb } = require('../db');
const auth = require('../middleware/auth');

const router = express.Router();

// Issue Challenge
router.post('/', auth, async (req, res) => {
    const { participant_ids, group_id, date } = req.body; // participant_ids includes creator

    if (!participant_ids || participant_ids.length < 2) {
        return res.status(400).json({ error: 'At least 2 participants required' });
    }

    try {
        const db = await openDb();

        // Verify all users are in the group
        const placeholders = participant_ids.map(() => '?').join(',');
        const members = await db.all(
            `SELECT user_id, tag_number FROM group_members WHERE group_id = ? AND user_id IN (${placeholders})`,
            [group_id, ...participant_ids]
        );

        if (members.length !== participant_ids.length) {
            return res.status(400).json({ error: 'All participants must be in the group' });
        }

        // Create Challenge
        const result = await db.run(
            'INSERT INTO challenges (group_id, creator_id, battle_date, status) VALUES (?, ?, ?, ?)',
            [group_id, req.user.id, date, 'pending']
        );
        const challengeId = result.lastID;

        // Add Participants
        for (const userId of participant_ids) {
            const status = userId === req.user.id ? 'accepted' : 'pending';
            await db.run(
                'INSERT INTO challenge_participants (challenge_id, user_id, status) VALUES (?, ?, ?)',
                [challengeId, userId, status]
            );
        }

        res.status(201).json({ id: challengeId, message: 'Challenge issued' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server error' });
    }
});

// Get My Challenges
router.get('/', auth, async (req, res) => {
    try {
        const db = await openDb();
        // Get challenges where user is a participant
        const challenges = await db.all(
            `SELECT c.*, g.name as group_name, cp.status as my_status
       FROM challenges c
       JOIN challenge_participants cp ON c.id = cp.challenge_id
       JOIN groups g ON c.group_id = g.id
       WHERE cp.user_id = ?`,
            [req.user.id]
        );

        // For each challenge, get all participants
        for (const challenge of challenges) {
            challenge.participants = await db.all(
                `SELECT u.id as user_id, u.username, cp.status, cp.score
         FROM challenge_participants cp
         JOIN users u ON cp.user_id = u.id
         WHERE cp.challenge_id = ?`,
                [challenge.id]
            );
        }

        res.json(challenges);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server error' });
    }
});

// Respond to Challenge
router.put('/:id/status', auth, async (req, res) => {
    const { status } = req.body; // 'accepted', 'declined'

    try {
        const db = await openDb();
        const participant = await db.get(
            'SELECT * FROM challenge_participants WHERE challenge_id = ? AND user_id = ?',
            [req.params.id, req.user.id]
        );

        if (!participant) {
            return res.status(404).json({ error: 'Participant not found' });
        }

        await db.run(
            'UPDATE challenge_participants SET status = ? WHERE id = ?',
            [status, participant.id]
        );

        // Check if all accepted
        const allParticipants = await db.all(
            'SELECT status FROM challenge_participants WHERE challenge_id = ?',
            [req.params.id]
        );

        const allAccepted = allParticipants.every(p => p.status === 'accepted');
        if (allAccepted) {
            await db.run('UPDATE challenges SET status = ? WHERE id = ?', ['accepted', req.params.id]);
        } else if (status === 'declined') {
            // If anyone declines, the challenge is declined/cancelled? Or just that person is out?
            // For simplicity, let's say if anyone declines, the challenge is cancelled.
            await db.run('UPDATE challenges SET status = ? WHERE id = ?', ['declined', req.params.id]);
        }

        res.json({ message: `Status updated to ${status}` });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server error' });
    }
});

// Submit Result
router.post('/:id/result', auth, async (req, res) => {
    const { scores } = req.body; // { userId: score, userId2: score }

    try {
        const db = await openDb();
        const challenge = await db.get('SELECT * FROM challenges WHERE id = ?', [req.params.id]);

        if (!challenge) {
            return res.status(404).json({ error: 'Challenge not found' });
        }

        // Update scores
        for (const [userId, score] of Object.entries(scores)) {
            await db.run(
                'UPDATE challenge_participants SET score = ? WHERE challenge_id = ? AND user_id = ?',
                [score, req.params.id, userId]
            );
        }

        // Calculate Tag Swaps
        // 1. Get current tags of all participants
        const participantIds = Object.keys(scores);
        const placeholders = participantIds.map(() => '?').join(',');
        const members = await db.all(
            `SELECT user_id, tag_number FROM group_members WHERE group_id = ? AND user_id IN (${placeholders})`,
            [challenge.group_id, ...participantIds]
        );

        // 2. Sort participants by score (asc)
        const sortedByScore = participantIds.sort((a, b) => scores[a] - scores[b]);

        // 3. Sort current tags (asc)
        const sortedTags = members.map(m => m.tag_number).sort((a, b) => a - b);

        // 4. Map new tags
        const proposedChanges = {};
        let hasChanges = false;

        for (let i = 0; i < sortedByScore.length; i++) {
            const userId = parseInt(sortedByScore[i]);
            const newTag = sortedTags[i];
            const currentTag = members.find(m => m.user_id === userId).tag_number;

            if (newTag !== currentTag) {
                proposedChanges[userId] = newTag;
                hasChanges = true;
            }
        }

        await db.run(
            'UPDATE challenges SET result_data = ?, status = ? WHERE id = ?',
            [JSON.stringify(scores), 'pending_approval', req.params.id]
        );

        // Create Approval
        const initialVotes = JSON.stringify([{ user_id: req.user.id, vote: 'approve' }]);
        await db.run(
            'INSERT INTO approvals (challenge_id, proposed_rank_changes, votes, status) VALUES (?, ?, ?, ?)',
            [req.params.id, JSON.stringify(hasChanges ? proposedChanges : {}), initialVotes, 'pending']
        );

        res.json({ message: 'Result submitted, pending approval' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server error' });
    }
});

module.exports = router;
