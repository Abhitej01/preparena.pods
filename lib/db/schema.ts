/**
 * Local demo schema (SQLite).
 *
 * This mirrors the hosted Supabase/Postgres schema in
 * `supabase/migrations/20261205000100_init.sql`.
 *
 * The local backend exists so the prototype can be demonstrated without
 * cloud credentials. Business rules are enforced in the database where
 * possible (unique membership, one owner, pod capacity trigger) and in the
 * service layer for rules that need application context (owner cannot leave).
 */
export const LOCAL_SCHEMA = `
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL COLLATE NOCASE UNIQUE,
  password_hash TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS profiles (
  id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL CHECK (length(full_name) BETWEEN 2 AND 80),
  avatar_url TEXT,
  preferred_exam TEXT NOT NULL DEFAULT 'Other'
    CHECK (preferred_exam IN ('JEE', 'NEET', 'UPSC', 'Other')),
  is_demo INTEGER NOT NULL DEFAULT 0 CHECK (is_demo IN (0, 1)),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS pods (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL CHECK (length(name) BETWEEN 3 AND 60),
  description TEXT NOT NULL CHECK (length(description) BETWEEN 10 AND 600),
  exam TEXT NOT NULL CHECK (exam IN ('JEE', 'NEET', 'UPSC', 'Other')),
  subject TEXT NOT NULL CHECK (length(subject) BETWEEN 2 AND 40),
  preparation_level TEXT NOT NULL
    CHECK (preparation_level IN ('Beginner', 'Intermediate', 'Advanced')),
  created_by TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  is_demo INTEGER NOT NULL DEFAULT 0 CHECK (is_demo IN (0, 1)),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS pod_members (
  id TEXT PRIMARY KEY,
  pod_id TEXT NOT NULL REFERENCES pods(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  role TEXT NOT NULL DEFAULT 'member' CHECK (role IN ('owner', 'member')),
  joined_at TEXT NOT NULL,
  UNIQUE (pod_id, user_id)
);

CREATE UNIQUE INDEX IF NOT EXISTS pod_members_one_owner
  ON pod_members(pod_id) WHERE role = 'owner';
CREATE INDEX IF NOT EXISTS pod_members_user_id_idx ON pod_members(user_id);
CREATE INDEX IF NOT EXISTS pod_members_pod_id_idx ON pod_members(pod_id);

CREATE TABLE IF NOT EXISTS messages (
  id TEXT PRIMARY KEY,
  pod_id TEXT NOT NULL REFERENCES pods(id) ON DELETE CASCADE,
  sender_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  content TEXT NOT NULL CHECK (length(content) BETWEEN 1 AND 2000),
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS messages_pod_created_idx
  ON messages(pod_id, created_at);

CREATE TABLE IF NOT EXISTS goals (
  id TEXT PRIMARY KEY,
  pod_id TEXT NOT NULL REFERENCES pods(id) ON DELETE CASCADE,
  title TEXT NOT NULL CHECK (length(title) BETWEEN 3 AND 120),
  description TEXT,
  target_date TEXT,
  created_by TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS goals_pod_id_idx ON goals(pod_id);

CREATE TABLE IF NOT EXISTS goal_completions (
  id TEXT PRIMARY KEY,
  goal_id TEXT NOT NULL REFERENCES goals(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  completed_at TEXT NOT NULL,
  UNIQUE (goal_id, user_id)
);
CREATE INDEX IF NOT EXISTS goal_completions_goal_id_idx
  ON goal_completions(goal_id);
CREATE INDEX IF NOT EXISTS goal_completions_user_id_idx
  ON goal_completions(user_id);

CREATE TABLE IF NOT EXISTS sessions (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS sessions_user_id_idx ON sessions(user_id);

-- Defense in depth: the seventh-member rule is enforced by the database,
-- not only by the UI. The service layer also uses an immediate transaction.
CREATE TRIGGER IF NOT EXISTS pod_members_capacity_guard
BEFORE INSERT ON pod_members
WHEN (SELECT COUNT(*) FROM pod_members WHERE pod_id = NEW.pod_id) >= 7
BEGIN
  SELECT RAISE(ABORT, 'POD_FULL');
END;

-- A user can only be inserted as owner of a pod they created. Ownership
-- transfer is performed by the service layer and validated there.
CREATE TRIGGER IF NOT EXISTS pod_members_owner_insert_guard
BEFORE INSERT ON pod_members
WHEN NEW.role = 'owner'
  AND NOT EXISTS (
    SELECT 1 FROM pods WHERE id = NEW.pod_id AND created_by = NEW.user_id
  )
BEGIN
  SELECT RAISE(ABORT, 'INVALID_OWNER');
END;

`;
