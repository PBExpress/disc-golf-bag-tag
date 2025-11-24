const express = require('express');
const { openDb } = require('../db');
const auth = require('../middleware/auth');

const router = express.Router();

// Get Pending Approvals
router.get('/', auth, async (req, res) => {
    try {
        const db = await openDb();
        // Get approvals for groups the user is a member of
        const approvals = await db.all(
            `SELECT a.*, c.group_id, g.name as group_name
       FROM approvals a
       JOIN challenges c ON a.challenge_id = c.id
       JOIN groups g ON c.group_id = g.id
       JOIN group_members gm ON gm.group_id = c.group_id
       WHERE gm.user_id = ? AND a.status = 'pending'`,
            [req.user.id]
        );
        res.json(approvals);
    } catch (err) {
        res.status(500).json({ error: 'Server error' });
    }
});

// Vote on Approval
router.post('/:id/vote', auth, async (req, res) => {
    const { vote } = req.body; // 'approve', 'reject'

    try {
        const db = await openDb();
        const approval = await db.get('SELECT * FROM approvals WHERE id = ?', [req.params.id]);

        if (!approval) {
            return res.status(404).json({ error: 'Approval not found' });
        }

        const challenge = await db.get('SELECT * FROM challenges WHERE id = ?', [approval.challenge_id]);

        // Verify user is in group
        const member = await db.get(
            'SELECT * FROM group_members WHERE user_id = ? AND group_id = ?',
            [req.user.id, challenge.group_id]
        );

        if (!member) {
            return res.status(403).json({ error: 'Not a member of this group' });
        }

        // Add vote
        let votes = JSON.parse(approval.votes || '[]');
        // Remove previous vote if exists
        votes = votes.filter(v => v.user_id !== req.user.id);
        votes.push({ user_id: req.user.id, vote });

        await db.run('UPDATE approvals SET votes = ? WHERE id = ?', [JSON.stringify(votes), req.params.id]);

        // Check for majority of PARTICIPANTS
        const participantsCount = await db.get(
            'SELECT COUNT(*) as count FROM challenge_participants WHERE challenge_id = ?',
            [approval.challenge_id]
        );

        const approveVotes = votes.filter(v => v.vote === 'approve').length;
        const rejectVotes = votes.filter(v => v.vote === 'reject').length;
        const majority = Math.floor(participantsCount.count / 2) + 1;

        if (approveVotes >= majority) {
            // Execute Swap
            const changes = JSON.parse(approval.proposed_rank_changes);
            for (const [userId, newRank] of Object.entries(changes)) {
                await db.run(
                    'UPDATE group_members SET tag_number = ? WHERE user_id = ? AND group_id = ?',
                    [newRank, userId, challenge.group_id]
                );
            }

            await db.run('UPDATE approvals SET status = ? WHERE id = ?', ['approved', req.params.id]);
            await db.run('UPDATE challenges SET status = ? WHERE id = ?', ['completed', challenge.id]);

            return res.json({ message: 'Vote recorded. Majority reached, ranks updated.' });
        } else if (rejectVotes >= majority) {
            await db.run('UPDATE approvals SET status = ? WHERE id = ?', ['rejected', req.params.id]);
            await db.run('UPDATE challenges SET status = ? WHERE id = ?', ['completed', challenge.id]);
            return res.json({ message: 'Vote recorded. Majority rejected.' });
        }

        res.json({ message: 'Vote recorded' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server error' });
    }
});

module.exports = router;
