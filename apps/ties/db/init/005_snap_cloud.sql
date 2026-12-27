-- hyperties.org's own Snap! Cloud (lib/server/snapcloud.js), which Snap! on this site saves to.
--
-- Users stay generic: what a Snap! user has that every account has (the name, the email, when it
-- was made) is in users' own columns; what only Snap! needs is under users.metadata.snap:
-- `loginHash`, a bcrypt of the SHA-512 of the password, which is what Snap!'s login dialog sends.
-- Projects keep Snap!'s field names (snapCloud's projects table), so the JSON the editor reads is
-- the rows as they are.

ALTER TABLE users ADD COLUMN IF NOT EXISTS email TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS users_email_idx ON users (lower(email)) WHERE email IS NOT NULL;
COMMENT ON COLUMN users.email IS 'The address the account was invited at, or set since';

-- An invitation's address becomes its account's.
UPDATE users u SET email = i.email
FROM invites i
WHERE i.used_by = u.id AND u.email IS NULL
  AND NOT EXISTS (SELECT 1 FROM users o WHERE lower(o.email) = lower(i.email));

-- The Snap! Cloud account at Berkeley that was saved here for the bridge is no longer used.
UPDATE users SET metadata = metadata #- '{snap,username}' #- '{snap,password}' WHERE metadata ? 'snap';
UPDATE users SET metadata = metadata - 'snap' WHERE metadata -> 'snap' = '{}'::jsonb;

CREATE TABLE IF NOT EXISTS snap_projects (
    id              BIGSERIAL PRIMARY KEY,
    user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    projectname     TEXT NOT NULL,
    notes           TEXT NOT NULL DEFAULT '',
    xml             TEXT NOT NULL,
    media           TEXT NOT NULL DEFAULT '',
    thumbnail       TEXT NOT NULL DEFAULT '',
    ispublic        BOOLEAN NOT NULL DEFAULT false,
    ispublished     BOOLEAN NOT NULL DEFAULT false,
    remixed_from    BIGINT REFERENCES snap_projects(id) ON DELETE SET NULL,
    created         TIMESTAMPTZ NOT NULL DEFAULT now(),
    lastupdated     TIMESTAMPTZ NOT NULL DEFAULT now(),
    lastshared      TIMESTAMPTZ,
    firstpublished  TIMESTAMPTZ,
    -- Deleted projects are kept, as snapCloud keeps them, until an admin clears them.
    deleted         TIMESTAMPTZ
);

CREATE UNIQUE INDEX IF NOT EXISTS snap_projects_name_idx ON snap_projects (user_id, projectname) WHERE deleted IS NULL;
CREATE INDEX IF NOT EXISTS snap_projects_published_idx ON snap_projects (firstpublished DESC) WHERE ispublished AND deleted IS NULL;

COMMENT ON TABLE snap_projects IS 'Snap! projects saved to hyperties.org''s own Snap! Cloud, with snapCloud''s field names';
