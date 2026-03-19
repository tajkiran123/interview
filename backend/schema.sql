-- =============================================
-- InterviewCoach Database Schema
-- Mirrors the SQLAlchemy models used by backend/app/database.py
-- =============================================

CREATE TABLE IF NOT EXISTS users (
  id                VARCHAR(36) PRIMARY KEY,
  email             VARCHAR(255) UNIQUE,
  name              VARCHAR(60) NOT NULL,
  password_hash     TEXT,
  is_guest          BOOLEAN NOT NULL DEFAULT FALSE,
  created_at        TIMESTAMP NOT NULL,
  updated_at        TIMESTAMP NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);

CREATE TABLE IF NOT EXISTS practice_sessions (
  id                VARCHAR(36) PRIMARY KEY,
  user_id           VARCHAR(36) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  file_id           VARCHAR(80),
  topic             VARCHAR(120) NOT NULL,
  difficulty        VARCHAR(20) NOT NULL,
  role              VARCHAR(80),
  company           VARCHAR(80),
  fallback_used     BOOLEAN NOT NULL DEFAULT FALSE,
  created_at        TIMESTAMP NOT NULL,
  updated_at        TIMESTAMP NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_practice_sessions_user_id ON practice_sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_practice_sessions_file_id ON practice_sessions(file_id);

CREATE TABLE IF NOT EXISTS practice_questions (
  id                   VARCHAR(120) PRIMARY KEY,
  session_id           VARCHAR(36) NOT NULL REFERENCES practice_sessions(id) ON DELETE CASCADE,
  question_text        TEXT NOT NULL,
  question_type        VARCHAR(32),
  expected_keywords_json TEXT NOT NULL DEFAULT '[]',
  context_snippets_json  TEXT NOT NULL DEFAULT '[]',
  time_limit_seconds   INTEGER NOT NULL DEFAULT 120,
  created_at           TIMESTAMP NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_practice_questions_session_id ON practice_questions(session_id);

CREATE TABLE IF NOT EXISTS practice_attempts (
  id                      VARCHAR(36) PRIMARY KEY,
  question_id             VARCHAR(120) NOT NULL REFERENCES practice_questions(id) ON DELETE CASCADE,
  answer_text             TEXT NOT NULL,
  score                   INTEGER,
  breakdown_json          TEXT NOT NULL DEFAULT '{}',
  model_answer            TEXT,
  actionable_feedback_json TEXT NOT NULL DEFAULT '[]',
  keywords_present_json   TEXT NOT NULL DEFAULT '[]',
  keywords_missing_json   TEXT NOT NULL DEFAULT '[]',
  confidence              FLOAT,
  created_at              TIMESTAMP NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_practice_attempts_question_id ON practice_attempts(question_id);

CREATE TABLE IF NOT EXISTS discussion_threads (
  id                    VARCHAR(36) PRIMARY KEY,
  topic                 VARCHAR(120) NOT NULL,
  objective             VARCHAR(200),
  created_at            TIMESTAMP NOT NULL,
  updated_at            TIMESTAMP NOT NULL,
  created_by_user_id    VARCHAR(36) NOT NULL REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS discussion_participants (
  id                    INTEGER PRIMARY KEY AUTOINCREMENT,
  thread_id             VARCHAR(36) NOT NULL REFERENCES discussion_threads(id) ON DELETE CASCADE,
  user_id               VARCHAR(36) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  joined_at             TIMESTAMP NOT NULL,
  CONSTRAINT uq_discussion_thread_user UNIQUE (thread_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_discussion_participants_thread_id ON discussion_participants(thread_id);
CREATE INDEX IF NOT EXISTS idx_discussion_participants_user_id ON discussion_participants(user_id);

CREATE TABLE IF NOT EXISTS discussion_messages (
  id                    VARCHAR(36) PRIMARY KEY,
  thread_id             VARCHAR(36) NOT NULL REFERENCES discussion_threads(id) ON DELETE CASCADE,
  user_id               VARCHAR(36) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  user_name_snapshot    VARCHAR(60) NOT NULL,
  content               TEXT NOT NULL,
  created_at            TIMESTAMP NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_discussion_messages_thread_id ON discussion_messages(thread_id);
CREATE INDEX IF NOT EXISTS idx_discussion_messages_user_id ON discussion_messages(user_id);
