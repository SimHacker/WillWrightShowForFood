-- Invitations to make an account, sent to an email address by an admin. The link carries a token;
-- only its SHA-256 is kept, so this table can't be used to sign up. Used once, before it expires.

CREATE TABLE IF NOT EXISTS invites (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email           TEXT NOT NULL,
    token_hash      TEXT NOT NULL UNIQUE,
    roles           TEXT[] NOT NULL DEFAULT '{}',
    note            TEXT NOT NULL DEFAULT '',
    created_by      UUID REFERENCES users(id) ON DELETE SET NULL,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    expires_at      TIMESTAMPTZ NOT NULL,
    used_at         TIMESTAMPTZ,
    used_by         UUID REFERENCES users(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS invites_email_idx ON invites (email);

COMMENT ON TABLE invites IS 'Invitations to make an account: one-time links, by email, from an admin';
