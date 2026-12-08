CREATE TABLE IF NOT EXISTS events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  day TEXT NOT NULL,          -- YYYY-MM-DD, no timestamp
  tool TEXT NOT NULL,
  cat TEXT,
  kind TEXT,                  -- 'use' | 'run' | 'drop' | 'search-none'
  ms INTEGER,
  ok INTEGER
);
CREATE INDEX IF NOT EXISTS ev_day ON events(day);
CREATE INDEX IF NOT EXISTS ev_tool ON events(tool);
CREATE TABLE IF NOT EXISTS admin (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  hash TEXT NOT NULL,
  salt TEXT NOT NULL,
  iter INTEGER NOT NULL,
  created TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS sessions (
  sid_hash TEXT PRIMARY KEY,  -- session id stored hashed
  expires INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS logins (
  ip TEXT PRIMARY KEY,        -- kept max 15 min, only for rate limiting, never logged
  fails INTEGER NOT NULL,
  blocked_until INTEGER
);
