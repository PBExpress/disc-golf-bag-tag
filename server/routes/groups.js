const express = require('express');
const { openDb } = require('../db');
const auth = require('../middleware/auth');
const multer = require('multer');
const path = require('path');

const router = express.Router();

// Multer Setup
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, 'uploads/');
    },
    filename: (req, file, cb) => {
        cb(null, Date.now() + path.extname(file.originalname));
    }
});
const upload = multer({ storage });

// Create Group (Bag Tag Battle Group)
router.post('/', auth, upload.single('image'), async (req, res) => {
    const { name, description, location } = req.body;
    const picture_url = req.file ? `/uploads/${req.file.filename}` : null;

    if (!name) {
        return res.status(400).json({ error: 'Group name is required' });
    }

    try {
        const db = await openDb();
        const result = await db.run(
            'INSERT INTO groups (name, description, location, picture_url, creator_id) VALUES (?, ?, ?, ?, ?)',
            [name, description, location, picture_url, req.user.id]
        );

        // Add creator as member with tag #1 (default, can be changed later)
        await db.run(
            'INSERT INTO group_members (user_id, group_id, tag_number, role) VALUES (?, ?, ?, ?)',
            [req.user.id, result.lastID, 1, 'admin']
        );

        res.status(201).json({ id: result.lastID, name, description, picture_url });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server error' });
    }
});

// List Groups
router.get('/', async (req, res) => {
    try {
        const db = await openDb();
        const groups = await db.all('SELECT * FROM groups');
        res.json(groups);
    } catch (err) {
        res.status(500).json({ error: 'Server error' });
    }
});

// Get My Groups
router.get('/my', auth, async (req, res) => {
    try {
        const db = await openDb();
        const groups = await db.all(
            `SELECT g.*, gm.tag_number, gm.role 
       FROM groups g
       JOIN group_members gm ON g.id = gm.group_id
       WHERE gm.user_id = ?`,
            [req.user.id]
        );
        res.json(groups);
    } catch (err) {
        res.status(500).json({ error: 'Server error' });
    }
});

// Get Group Details
router.get('/:id', async (req, res) => {
    try {
        const db = await openDb();
        const group = await db.get('SELECT * FROM groups WHERE id = ?', [req.params.id]);

        if (!group) {
            return res.status(404).json({ error: 'Group not found' });
        }

        const members = await db.all(
            `SELECT u.id, u.username, u.profile_pic, gm.tag_number, gm.role 
       FROM group_members gm 
       JOIN users u ON gm.user_id = u.id 
       WHERE gm.group_id = ? 
       ORDER BY gm.tag_number ASC`,
            [req.params.id]
        );

        res.json({ ...group, members });
    } catch (err) {
        res.status(500).json({ error: 'Server error' });
    }
});

// Join Group
router.post('/:id/join', auth, async (req, res) => {
    try {
        const db = await openDb();
        const group = await db.get('SELECT * FROM groups WHERE id = ?', [req.params.id]);

        if (!group) {
            return res.status(404).json({ error: 'Group not found' });
        }

        // Check if already member
        const existingMember = await db.get(
            'SELECT * FROM group_members WHERE user_id = ? AND group_id = ?',
            [req.user.id, req.params.id]
        );

        if (existingMember) {
            return res.status(400).json({ error: 'Already a member' });
        }

        // Check capacity
        const memberCount = await db.get(
            'SELECT COUNT(*) as count FROM group_members WHERE group_id = ?',
            [req.params.id]
        );

        if (memberCount.count >= group.max_members) {
            return res.status(400).json({ error: 'Group is full' });
        }

        // Assign next tag
        const nextTag = memberCount.count + 1;

        await db.run(
            'INSERT INTO group_members (user_id, group_id, tag_number) VALUES (?, ?, ?)',
            [req.user.id, req.params.id, nextTag]
        );

        res.json({ message: 'Joined group successfully', tag_number: nextTag });
    } catch (err) {
        res.status(500).json({ error: 'Server error' });
    }
});

// Admin: Distribute Tags
router.put('/:id/tags', auth, async (req, res) => {
    const { tags } = req.body; // { userId: newTagNumber, ... }

    try {
        const db = await openDb();

        // Verify Admin
        const member = await db.get(
            'SELECT role FROM group_members WHERE user_id = ? AND group_id = ?',
            [req.user.id, req.params.id]
        );

        if (!member || member.role !== 'admin') {
            return res.status(403).json({ error: 'Admin access required' });
        }

        // Update Tags
        for (const [userId, tagNum] of Object.entries(tags)) {
            await db.run(
                'UPDATE group_members SET tag_number = ? WHERE user_id = ? AND group_id = ?',
                [tagNum, userId, req.params.id]
            );
        }

        res.json({ message: 'Tags updated successfully' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server error' });
    }
});

module.exports = router;
