-- Per-user settings, one key per integration so they never step on each other: `snap` is the
-- person's Snap! Cloud account, { username, password }, for logging in through the Snap! Cloud
-- bridge (the password as typed; the login sends Snap!'s SHA-512 of it).

ALTER TABLE users ADD COLUMN IF NOT EXISTS metadata JSONB NOT NULL DEFAULT '{}'::jsonb;

COMMENT ON COLUMN users.metadata IS 'Per-user settings, one key per integration (snap: the Snap! Cloud account), as JSON';

-- What a user may do: 'user', or 'admin' (the Admin page: everyone's accounts).
ALTER TABLE users ADD COLUMN IF NOT EXISTS role TEXT NOT NULL DEFAULT 'user';
DO $$ BEGIN
    ALTER TABLE users ADD CONSTRAINT users_role_check CHECK (role IN ('user', 'admin'));
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

COMMENT ON COLUMN users.role IS 'user, or admin: may list, make, change and delete accounts';
