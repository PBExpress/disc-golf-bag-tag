const express = require('express');
const { openDb } = require('../db');
const auth = require('../middleware/auth');

const router = express.Router();

// Get user profile by ID
router.get('/:id', async (req, res) => {
    try {
        const db = await openDb();
        const user = await db.get('SELECT id, username, profile_pic, created_at FROM users WHERE id = ?', [req.params.id]);

        if (!user) {
            return res.status(404).json({ error: 'User not found' });
        }

        // TODO: Fetch stats (wins, losses, current tags)

        res.json(user);
    } catch (err) {
        res.status(500).json({ error: 'Server error' });
    }
});

module.exports = router;
