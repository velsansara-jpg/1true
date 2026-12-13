// Database layer: one SQLite file (data/1true.db), built into Node.js (node:sqlite).
// The same database and API are meant to be shared by the website and a future mobile / Telegram app.
import { DatabaseSync } from 'node:sqlite';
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
  db.exec(SCHEMA);
  // small migrations for databases created by an older version
  try { db.exec('ALTER TABLE places ADD COLUMN pass_percent INTEGER'); } catch { /* already there */ }
  try { db.exec('ALTER TABLE passes ADD COLUMN freeze_used INTEGER NOT NULL DEFAULT 0'); } catch { /* already there */ }
  return db;
}

const SCHEMA = `
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('visitor','organizer','hostel')),
  city TEXT,
  avatar_color TEXT,
  created_at TEXT NOT NULL,
  is_demo_login INTEGER NOT NULL DEFAULT 0      -- shown on the "choose profile" screen
);

CREATE TABLE IF NOT EXISTS sessions (
  token TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id),
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS places (
  id INTEGER PRIMARY KEY,
  slug TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  type TEXT NOT NULL,                 -- resort | hostel | guesthouse | camp | activity
  area TEXT NOT NULL,                 -- Charvak, Chimgan, Brichmulla ... (real places of Tashkent region)
  district TEXT NOT NULL,
  lat REAL NOT NULL,
  lng REAL NOT NULL,
  radius_m INTEGER NOT NULL DEFAULT 500,
  description TEXT,
  price_from INTEGER,                 -- UZS per night / per person
  amenities TEXT,                     -- JSON array
  owner_id INTEGER REFERENCES users(id),
  is_verified INTEGER NOT NULL DEFAULT 0,  -- connected to 1True (has a kiosk QR at reception)
  qr_secret TEXT,                     -- server-only secret used to generate rotating codes
  kiosk_key TEXT,                     -- key the owner uses to open the kiosk screen
  cover TEXT                          -- hue for the generated cover image
);

CREATE TABLE IF NOT EXISTS visits (
  id INTEGER PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id),
  place_id INTEGER NOT NULL REFERENCES places(id),
  checked_in_at TEXT NOT NULL,
  lat REAL, lng REAL,
  distance_m INTEGER,
  location_mode TEXT NOT NULL DEFAULT 'gps',   -- gps | demo
  review_started_at TEXT                       -- points are given at this moment, before any rating
);

CREATE TABLE IF NOT EXISTS reviews (
  id INTEGER PRIMARY KEY,
  place_id INTEGER NOT NULL REFERENCES places(id),
  user_id INTEGER REFERENCES users(id),
  visit_id INTEGER REFERENCES visits(id),      -- NULL = old review imported from maps/Telegram (not QR verified)
  author_name TEXT NOT NULL,
  author_account_age_days INTEGER,             -- for imported reviews
  author_reviews_total INTEGER,                -- for imported reviews
  rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  text TEXT NOT NULL,
  tags TEXT,                                   -- JSON array
  source TEXT NOT NULL DEFAULT '1true',        -- 1true | google_maps | telegram | yandex_maps
  created_at TEXT NOT NULL,
  ai_flagged INTEGER NOT NULL DEFAULT 0,
  ai_score REAL,
  ai_reasons TEXT,                             -- JSON array of human-readable reasons
  owner_reply TEXT
);

CREATE TABLE IF NOT EXISTS live_reports (
  id INTEGER PRIMARY KEY,
  place_id INTEGER NOT NULL REFERENCES places(id),
  user_id INTEGER NOT NULL REFERENCES users(id),
  visit_id INTEGER NOT NULL REFERENCES visits(id),
  crowd TEXT,     -- quiet | moderate | busy
  water TEXT,     -- clean | warm | cold | closed | none
  road TEXT,      -- good | bumpy | traffic | closed
  note TEXT,
  photo TEXT,     -- URL
  created_at TEXT NOT NULL,
  is_seed INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS deals (
  id INTEGER PRIMARY KEY,
  place_id INTEGER NOT NULL REFERENCES places(id),
  title TEXT NOT NULL,
  description TEXT,
  points_cost INTEGER NOT NULL DEFAULT 0,
  percent_off INTEGER,
  valid_until TEXT,
  active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS points_log (
  id INTEGER PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id),
  amount INTEGER NOT NULL,
  reason TEXT NOT NULL,
  place_id INTEGER REFERENCES places(id),
  visit_id INTEGER REFERENCES visits(id),
  created_at TEXT NOT NULL
);

-- social + planning features
CREATE TABLE IF NOT EXISTS follows (
  user_id INTEGER NOT NULL REFERENCES users(id),
  friend_id INTEGER NOT NULL REFERENCES users(id),
  created_at TEXT NOT NULL,
  PRIMARY KEY (user_id, friend_id)
);
CREATE TABLE IF NOT EXISTS favorites (
  user_id INTEGER NOT NULL REFERENCES users(id),
  place_id INTEGER NOT NULL REFERENCES places(id),
  created_at TEXT NOT NULL,
  PRIMARY KEY (user_id, place_id)
);
CREATE TABLE IF NOT EXISTS trips (
  id INTEGER PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id),
  name TEXT NOT NULL,
  trip_date TEXT,
  created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS trip_places (
  trip_id INTEGER NOT NULL REFERENCES trips(id) ON DELETE CASCADE,
  place_id INTEGER NOT NULL REFERENCES places(id),
  position INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (trip_id, place_id)
);
CREATE TABLE IF NOT EXISTS passes (
  id INTEGER PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id),
  plan TEXT NOT NULL,
  price INTEGER NOT NULL,
  started_at TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  cancelled_at TEXT
);

CREATE INDEX IF NOT EXISTS idx_visits_place ON visits(place_id, checked_in_at);
CREATE INDEX IF NOT EXISTS idx_reviews_place ON reviews(place_id);
CREATE INDEX IF NOT EXISTS idx_live_place ON live_reports(place_id, created_at);
`;
