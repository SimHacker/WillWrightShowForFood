-- What a user may do: any number of roles, each a plain name ('admin', 'snap-tester', ...). Open
-- ended: no table of roles and no CHECK; the code lists the ones it acts on (ROLES in
-- lib/server/auth.js). 'admin' may list, make, change and delete accounts.

ALTER TABLE users ADD COLUMN IF NOT EXISTS roles TEXT[] NOT NULL DEFAULT '{}';

-- A single role column, from an earlier 002, becomes the first of its roles and goes.
DO $$ BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'users' AND column_name = 'role') THEN
        UPDATE users SET roles = ARRAY[role] WHERE role IS NOT NULL AND role <> 'user' AND NOT (role = ANY(roles));
        ALTER TABLE users DROP CONSTRAINT IF EXISTS users_role_check;
        ALTER TABLE users DROP COLUMN role;
    END IF;
END $$;

CREATE INDEX IF NOT EXISTS users_roles_idx ON users USING GIN (roles);

COMMENT ON COLUMN users.roles IS 'What the user may do: plain role names, any number (admin: the accounts)';
