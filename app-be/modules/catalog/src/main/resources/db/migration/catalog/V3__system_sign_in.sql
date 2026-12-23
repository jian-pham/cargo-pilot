-- Sign-in of system administrators. As in platform: only hashes are kept, and a spent token ends its session.
ALTER TABLE system_account
    ALTER COLUMN password_hash DROP NOT NULL,
    ADD COLUMN link_hash       char(64) UNIQUE,
    ADD COLUMN link_expires_at timestamptz,
    ADD CONSTRAINT link_has_an_end CHECK ((link_hash IS NULL) = (link_expires_at IS NULL));

CREATE TABLE system_refresh_token (
    id         bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    token_hash char(64)    NOT NULL UNIQUE,
    family_id  uuid        NOT NULL,
    user_id    bigint      NOT NULL REFERENCES system_account,
    expires_at timestamptz NOT NULL,
    spent_at   timestamptz,
    revoked    boolean     NOT NULL DEFAULT false,
    version    int         NOT NULL DEFAULT 0,
    created_by varchar(50) NOT NULL,
    created_at timestamptz NOT NULL,
    updated_by varchar(50) NOT NULL,
    updated_at timestamptz NOT NULL
);
CREATE INDEX system_refresh_token_family ON system_refresh_token (family_id);
CREATE INDEX system_refresh_token_user ON system_refresh_token (user_id);
