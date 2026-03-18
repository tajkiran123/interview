-- =============================================
-- InterviewCoach Database Schema (PostgreSQL)
-- =============================================

-- User accounts
CREATE TABLE IF NOT EXISTS users (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email        TEXT UNIQUE NOT NULL,
  name         TEXT,
  provider     TEXT DEFAULT 'email',   -- 'email', 'google', 'github'
  created_at   TIMESTAMP DEFAULT now()
);

-- Uploaded PDFs / file metadata
CREATE TABLE IF NOT EXISTS files (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id      UUID REFERENCES users(id) ON DELETE CASCADE,
  s3_key       TEXT,
  local_path   TEXT,
  title        TEXT,
  status       TEXT DEFAULT 'pending',  -- pending | indexed | failed
  chunk_count  INT DEFAULT 0,
  created_at   TIMESTAMP DEFAULT now()
);

-- Practice sessions
CREATE TABLE IF NOT EXISTS sessions (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id      UUID REFERENCES users(id) ON DELETE CASCADE,
  file_id      UUID REFERENCES files(id) ON DELETE SET NULL,
  topic        TEXT,
  difficulty   TEXT CHECK (difficulty IN ('beginner','intermediate','advanced')),
  role         TEXT,
  company      TEXT,
  fallback_used BOOLEAN DEFAULT false,
  created_at   TIMESTAMP DEFAULT now(),
  last_active  TIMESTAMP DEFAULT now()
);

-- Individual questions asked during sessions
CREATE TABLE IF NOT EXISTS questions (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id        UUID REFERENCES sessions(id) ON DELETE CASCADE,
  question_text     TEXT NOT NULL,
  question_type     TEXT,               -- technical | behavioral | theoretical | coding
  expected_keywords JSONB DEFAULT '[]',
  context_chunk_ids JSONB DEFAULT '[]',
  time_limit_secs   INT DEFAULT 120,
  created_at        TIMESTAMP DEFAULT now()
);

-- User attempts / answers
CREATE TABLE IF NOT EXISTS attempts (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  question_id   UUID REFERENCES questions(id) ON DELETE CASCADE,
  answer_text   TEXT,
  audio_url     TEXT,
  score         INT CHECK (score BETWEEN 0 AND 10),
  breakdown     JSONB,   -- { correctness, completeness, communication }
  feedback      TEXT,
  model_answer  TEXT,
  created_at    TIMESTAMP DEFAULT now()
);

-- Indexes for common queries
CREATE INDEX IF NOT EXISTS idx_sessions_user   ON sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_questions_sess  ON questions(session_id);
CREATE INDEX IF NOT EXISTS idx_attempts_quest  ON attempts(question_id);
CREATE INDEX IF NOT EXISTS idx_files_user      ON files(user_id);

-- LLM evaluation results (replaces/extends simple attempts)
CREATE TABLE IF NOT EXISTS evaluations (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  attempt_id          UUID REFERENCES attempts(id) ON DELETE CASCADE,
  actionable_feedback JSONB,         -- ["bullet1", "bullet2", "bullet3"]
  keywords_present    JSONB,
  keywords_missing    JSONB,
  confidence          FLOAT,
  prompt_hash         TEXT,
  created_at          TIMESTAMP DEFAULT now()
);

-- Audit log for all LLM calls
CREATE TABLE IF NOT EXISTS llm_call_log (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id    UUID REFERENCES sessions(id) ON DELETE SET NULL,
  endpoint      TEXT,
  model         TEXT,
  tokens_in     INT,
  tokens_out    INT,
  latency_ms    INT,
  prompt_hash   TEXT,
  fallback_used BOOLEAN DEFAULT false,
  created_at    TIMESTAMP DEFAULT now()
);
