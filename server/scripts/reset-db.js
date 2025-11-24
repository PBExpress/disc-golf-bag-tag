const { openDb } = require('../db');

async function resetDb() {
    const db = await openDb();
    await db.exec('DROP TABLE IF EXISTS approvals');
    await db.exec('DROP TABLE IF EXISTS challenge_participants');
    await db.exec('DROP TABLE IF EXISTS challenges');
    await db.exec('DROP TABLE IF EXISTS group_members');
    await db.exec('DROP TABLE IF EXISTS groups');
    await db.exec('DROP TABLE IF EXISTS users');

    // Re-run schema creation
    await db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      username TEXT UNIQUE NOT NULL,
      profile_pic TEXT,
      is_paid BOOLEAN DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS groups (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      description TEXT,
      location TEXT,
      picture_url TEXT,
      max_members INTEGER DEFAULT 100,
      creator_id INTEGER NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (creator_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS group_members (
      user_id INTEGER NOT NULL,
      group_id INTEGER NOT NULL,
      tag_number INTEGER,
      role TEXT DEFAULT 'member',
      joined_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (user_id, group_id),
      FOREIGN KEY (user_id) REFERENCES users(id),
      FOREIGN KEY (group_id) REFERENCES groups(id)
    );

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

    CREATE TABLE IF NOT EXISTS approvals (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      challenge_id INTEGER NOT NULL,
      proposed_rank_changes TEXT,
      votes TEXT,
      status TEXT DEFAULT 'pending',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (challenge_id) REFERENCES challenges(id)
    );
  `);
    console.log('Database reset complete');
}

resetDb();
