import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

/**
 * Database class (OOP Abstraction)
 * Wraps SQLite connection management and schema initialization
 * so services do not deal with low-level database setup details.
 */
export class Database {
  #connection;

  constructor(dbPath) {
    this.dbPath = dbPath;

    if (dbPath !== ':memory:') {
      const dir = path.dirname(dbPath);
      fs.mkdirSync(dir, { recursive: true });
    }

    this.#connection = new DatabaseSync(dbPath);
    this.#configure();
    this.initializeSchema();
  }

  #configure() {
    // Enforce relational foreign keys on every connection
    this.#connection.exec('PRAGMA foreign_keys = ON;');
    if (this.dbPath !== ':memory:') {
      this.#connection.exec('PRAGMA journal_mode = WAL;');
    }
  }

  initializeSchema() {
    this.#connection.exec(`
      CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        email TEXT NOT NULL UNIQUE,
        password TEXT NOT NULL,
        role TEXT NOT NULL CHECK (role IN ('student', 'staff')),
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      );

      CREATE TABLE IF NOT EXISTS issues (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        title TEXT NOT NULL,
        category TEXT NOT NULL,
        building TEXT NOT NULL DEFAULT '',
        location TEXT NOT NULL,
        description TEXT NOT NULL,
        image_url TEXT,
        status TEXT NOT NULL DEFAULT 'Open' CHECK (status IN ('Open', 'In Progress', 'Resolved')),
        priority TEXT NOT NULL DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high')),
        resolution_notes TEXT,
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        updated_at TEXT NOT NULL DEFAULT (datetime('now')),
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      );

      CREATE INDEX IF NOT EXISTS idx_issues_user_id ON issues(user_id);
      CREATE INDEX IF NOT EXISTS idx_issues_status ON issues(status);
      CREATE INDEX IF NOT EXISTS idx_issues_category ON issues(category);
    `);

    this.#ensureIssueColumns();
  }

  #ensureIssueColumns() {
    const columns = this.#connection.prepare('PRAGMA table_info(issues)').all();
    const names = new Set(columns.map((col) => col.name));

    if (!names.has('building')) {
      this.#connection.exec("ALTER TABLE issues ADD COLUMN building TEXT NOT NULL DEFAULT '';");
    }
    if (!names.has('priority')) {
      this.#connection.exec(
        "ALTER TABLE issues ADD COLUMN priority TEXT NOT NULL DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high'));"
      );
    }
  }

  prepare(sql) {
    return this.#connection.prepare(sql);
  }

  exec(sql) {
    return this.#connection.exec(sql);
  }

  close() {
    this.#connection.close();
  }
}
