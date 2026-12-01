CREATE TABLE accounts (
 id TEXT PRIMARY KEY NOT NULL,
 username TEXT NOT NULL UNIQUE,
 display_name TEXT NOT NULL,
 password_hash TEXT NOT NULL,
 role TEXT NOT NULL CHECK (role IN ('admin','group')),
 created_at INTEGER NOT NULL,
 last_seen INTEGER NOT NULL
);
--> statement-breakpoint
CREATE TABLE sessions (
 token_hash TEXT PRIMARY KEY NOT NULL,
 account_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
 expires_at INTEGER NOT NULL
);
--> statement-breakpoint
CREATE INDEX sessions_account ON sessions(account_id);
--> statement-breakpoint
CREATE TABLE progress (
 account_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
 level INTEGER NOT NULL CHECK (level BETWEEN 1 AND 6),
 completed_at INTEGER NOT NULL,
 PRIMARY KEY (account_id, level)
);
--> statement-breakpoint
CREATE TABLE challenges (
 token_hash TEXT PRIMARY KEY NOT NULL,
 session_hash TEXT NOT NULL REFERENCES sessions(token_hash) ON DELETE CASCADE,
 level INTEGER NOT NULL CHECK (level BETWEEN 1 AND 6),
 expires_at INTEGER NOT NULL
);
--> statement-breakpoint
CREATE TABLE attempts (
 account_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
 level INTEGER NOT NULL CHECK (level BETWEEN 1 AND 6),
 wrong_answers INTEGER NOT NULL DEFAULT 0,
 PRIMARY KEY (account_id, level)
);
--> statement-breakpoint
CREATE TABLE login_limits (
 key TEXT PRIMARY KEY NOT NULL,
 attempts INTEGER NOT NULL,
 expires_at INTEGER NOT NULL
);
