// Database layer: one SQLite file (data/1true.db), built into Node.js (node:sqlite).
// The same database and API are meant to be shared by the website and a future mobile / Telegram app.
import { DatabaseSync } from 'node:sqlite';
import { applySchema } from './schema.js';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const DATA_DIR = path.join(__dirname, '..', 'data');
export const UPLOAD_DIR = path.join(DATA_DIR, 'uploads');
export const DB_FILE = path.join(DATA_DIR, '1true.db');

fs.mkdirSync(UPLOAD_DIR, { recursive: true });

export function openDb() {
  const db = new DatabaseSync(DB_FILE);
  db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
  applySchema(db);
  return db;
}

