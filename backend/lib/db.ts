import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';

const dbPath = path.join(process.cwd(), 'data', 'inventory.db');

// Ensure data directory exists
const dataDir = path.dirname(dbPath);
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

// next build imports this file from many workers at once; a shared file there fails with SQLITE_BUSY
const db = new Database(process.env.NEXT_PHASE === 'phase-production-build' ? ':memory:' : dbPath);

db.pragma('journal_mode = WAL');

// Initialize schema
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      name TEXT NOT NULL,
      role TEXT NOT NULL,
      role_digit TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS projects (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      project_name TEXT NOT NULL,
      funding_source TEXT,
      budget_amount REAL NOT NULL,
      current_balance REAL NOT NULL,
      start_date DATE,
      end_date DATE,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS materials (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      barcode TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      category TEXT,
      unit TEXT,
      min_stock INTEGER DEFAULT 0,
      current_stock INTEGER DEFAULT 0,
      location_note TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS transactions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      material_id INTEGER,
      project_id INTEGER,
      user_id INTEGER,
      type TEXT NOT NULL,
      quantity INTEGER NOT NULL,
      cost REAL,
      receipt_url TEXT,
      status TEXT DEFAULT 'COMPLETED',
      timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY(material_id) REFERENCES materials(id),
      FOREIGN KEY(project_id) REFERENCES projects(id),
      FOREIGN KEY(user_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS activity_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER,
      action_type TEXT NOT NULL,
      description TEXT,
      ip_address TEXT,
      device_info TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY(user_id) REFERENCES users(id)
  );
`);

// Insert default admin if not exists
const adminExists = db.prepare('SELECT id FROM users WHERE username = ?').get('ADMIN');
if (!adminExists) {
  const bcrypt = require('bcryptjs');
  const hashedPassword = bcrypt.hashSync('admin123', 10);
  db.prepare('INSERT OR IGNORE INTO users (username, password, name, role, role_digit) VALUES (?, ?, ?, ?, ?)').run(
    'ADMIN', hashedPassword, 'System Administrator', 'ADMIN', '0'
  );
}

// Run migrations
try {
  db.exec("ALTER TABLE transactions ADD COLUMN status TEXT DEFAULT 'COMPLETED'");
} catch (e) {
  // Column might already exist
}

try {
  db.exec("ALTER TABLE transactions ADD COLUMN cost REAL");
} catch (e) {
  // Column might already exist
}

// is_loan marks a WITHDRAW that is meant to come back; only those can be returned
try {
  db.exec("ALTER TABLE transactions ADD COLUMN is_loan INTEGER DEFAULT 0");
} catch (e) {
  // Column might already exist
}

// Virtual lab: storage spots on an isometric floor grid. There is a single room.
db.exec(`
  CREATE TABLE IF NOT EXISTS rooms (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS storage_spots (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      room_id INTEGER NOT NULL REFERENCES rooms(id),
      name TEXT NOT NULL,
      x INTEGER NOT NULL DEFAULT 0,
      y INTEGER NOT NULL DEFAULT 0
  );
`);

db.exec("INSERT OR IGNORE INTO rooms (id, name) VALUES (1, 'Lab')");

try {
  db.exec("ALTER TABLE materials ADD COLUMN spot_id INTEGER");
} catch (e) {
  // Column might already exist
}

export default db;
