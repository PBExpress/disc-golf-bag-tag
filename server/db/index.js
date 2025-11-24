const sqlite3 = require('sqlite3').verbose();
const { open } = require('sqlite');
const path = require('path');
const fs = require('fs');

const dbPath = path.resolve(__dirname, 'database.sqlite');
const schemaPath = path.resolve(__dirname, 'schema.sql');

async function openDb() {
    return open({
        filename: dbPath,
        driver: sqlite3.Database
    });
}

async function initDb() {
    const db = await openDb();
    await db.exec(`
      CREATE TABLE IF NOT EXISTS challenges (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        group_id INTEGER NOT NULL,
        creator_id INTEGER NOT NULL,
        battle_date TEXT NOT NULL,
        status TEXT DEFAULT 'pending',
        result_data TEXT,
        FOREIGN KEY (group_id) REFERENCES groups(id),
        FOREIGN KEY (creator_id) REFERENCES users(id)
      );

      CREATE TABLE IF NOT EXISTS challenge_participants (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        challenge_id INTEGER NOT NULL,
        user_id INTEGER NOT NULL,
        status TEXT DEFAULT 'pending',
        score INTEGER,
        FOREIGN KEY (challenge_id) REFERENCES challenges(id),
        FOREIGN KEY (user_id) REFERENCES users(id)
      );
    `);
    console.log('Database initialized');
    return db;
}

module.exports = { openDb, initDb };
