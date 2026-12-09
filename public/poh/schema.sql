-- Cloudflare D1 (enggames-db) Schema for OSRS-Style Isometric POH System
CREATE TABLE IF NOT EXISTS player_houses (
  login_id TEXT PRIMARY KEY,
  plot_name TEXT NOT NULL DEFAULT 'Starter Flat',
  luxury_score INTEGER NOT NULL DEFAULT 150,
  likes_count INTEGER NOT NULL DEFAULT 0,
  layout_json TEXT NOT NULL,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS house_likes (
  host_login_id TEXT NOT NULL,
  visitor_login_id TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (host_login_id, visitor_login_id)
);

CREATE TABLE IF NOT EXISTS house_guestbook (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  host_login_id TEXT NOT NULL,
  visitor_login_id TEXT NOT NULL,
  visitor_name TEXT NOT NULL,
  visitor_class TEXT DEFAULT '',
  message TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
