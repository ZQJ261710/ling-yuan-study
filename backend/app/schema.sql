PRAGMA journal_mode=WAL;
PRAGMA foreign_keys=ON;
CREATE TABLE IF NOT EXISTS users (
 id INTEGER PRIMARY KEY, username TEXT UNIQUE NOT NULL, nickname TEXT NOT NULL,
 password_hash TEXT NOT NULL, preferences_json TEXT NOT NULL DEFAULT '{}',
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS tasks (
 user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, id TEXT NOT NULL,
 title TEXT NOT NULL, status TEXT NOT NULL CHECK(status IN ('todo','done')),
 priority TEXT NOT NULL DEFAULT 'normal', pomodoro_dots INTEGER NOT NULL DEFAULT 0,
 substeps_json TEXT NOT NULL DEFAULT '[]', created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, deleted INTEGER NOT NULL DEFAULT 0,
 PRIMARY KEY(user_id,id)
);
CREATE TABLE IF NOT EXISTS focus_sessions (
 user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, id TEXT NOT NULL,
 task_id TEXT, task_title TEXT NOT NULL, duration_minutes INTEGER NOT NULL, mode TEXT NOT NULL,
 started_at TEXT NOT NULL, completed_at TEXT NOT NULL, local_date TEXT NOT NULL,
 feedback TEXT, feedback_source TEXT,
 PRIMARY KEY(user_id,id), FOREIGN KEY(user_id,task_id) REFERENCES tasks(user_id,id)
);
CREATE INDEX IF NOT EXISTS sessions_by_day ON focus_sessions(user_id,local_date,completed_at);
CREATE TABLE IF NOT EXISTS user_memory (
 user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
 profile_summary TEXT NOT NULL DEFAULT '', study_habits TEXT NOT NULL DEFAULT '',
 recent_context TEXT NOT NULL DEFAULT '', last_greeting_slot TEXT, last_greeting_text TEXT,
 greeting_source TEXT, updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 revision INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS ai_usage_daily (
 user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 date_str TEXT NOT NULL, call_count INTEGER NOT NULL, PRIMARY KEY(user_id,date_str)
);
CREATE TABLE IF NOT EXISTS web_chat_messages (
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 role TEXT NOT NULL CHECK(role IN ('user','assistant')),
 content TEXT NOT NULL,
 meta_tag TEXT NOT NULL DEFAULT '',
 action TEXT NOT NULL DEFAULT '',
 source_event_id TEXT NOT NULL DEFAULT '',
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS web_chat_by_user ON web_chat_messages(user_id, id DESC);
