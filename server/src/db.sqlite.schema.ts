/**
 * SQLite 建表脚本（与 sql/schema.sql 保持一致）
 * 仅在 DB_DRIVER=sqlite 且表不存在时自动执行，方便本地零配置起服务。
 */
export const SQLITE_SCHEMA = `
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  openid TEXT NOT NULL UNIQUE,
  unionid TEXT,
  nickname TEXT NOT NULL DEFAULT '',
  avatar TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS events (
  id TEXT PRIMARY KEY,
  host_id TEXT NOT NULL,
  title TEXT NOT NULL,
  cover TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL,
  location_name TEXT NOT NULL,
  address TEXT NOT NULL DEFAULT '',
  latitude REAL,
  longitude REAL,
  start_time TEXT NOT NULL,
  end_time TEXT NOT NULL,
  capacity INTEGER NOT NULL DEFAULT 0,
  joined_count INTEGER NOT NULL DEFAULT 0,
  fee INTEGER NOT NULL DEFAULT 0,
  description TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'published',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS enrollments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  event_id TEXT NOT NULL,
  user_id TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'joined',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(event_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_ev_status_start ON events(status, start_time);
CREATE INDEX IF NOT EXISTS idx_ev_category ON events(category);
CREATE INDEX IF NOT EXISTS idx_ev_host ON events(host_id);
CREATE INDEX IF NOT EXISTS idx_en_event_status ON enrollments(event_id, status);
CREATE INDEX IF NOT EXISTS idx_en_user_status ON enrollments(user_id, status);
`;

/** 建表（幂等） */
export function ensureSqliteSchema(pool: { db: { exec: (sql: string) => void } }): void {
  pool.db.exec(SQLITE_SCHEMA);
}
