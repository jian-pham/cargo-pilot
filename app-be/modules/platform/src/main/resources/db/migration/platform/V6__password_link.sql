-- A link lets a user choose the password (tenants AC-10). Only its hash is kept. Until the first one is used there is no password.
ALTER TABLE app_user
    ALTER COLUMN password_hash DROP NOT NULL,
    ADD COLUMN email           varchar(200),
    ADD COLUMN link_hash       char(64) UNIQUE,
    ADD COLUMN link_expires_at timestamptz,
    ADD CONSTRAINT link_has_an_end CHECK ((link_hash IS NULL) = (link_expires_at IS NULL));
