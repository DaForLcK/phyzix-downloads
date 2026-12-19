CREATE TABLE public_profile (
  user_id TEXT PRIMARY KEY NOT NULL,
  username TEXT UNIQUE COLLATE NOCASE NOT NULL,
  created_at INTEGER NOT NULL
);
--> statement-breakpoint
CREATE TABLE physics_duel (
  code TEXT PRIMARY KEY NOT NULL,
  owner TEXT NOT NULL,
  open_until INTEGER NOT NULL,
  expires_at INTEGER NOT NULL,
  revision INTEGER NOT NULL DEFAULT 1,
  state TEXT NOT NULL
);
--> statement-breakpoint
CREATE INDEX physics_duel_owner ON physics_duel (owner, open_until);
--> statement-breakpoint
CREATE INDEX physics_duel_expiry ON physics_duel (expires_at);
