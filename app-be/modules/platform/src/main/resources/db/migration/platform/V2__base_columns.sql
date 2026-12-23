-- Every entity extends BaseEntity: a numeric id, a version, and who and when. Existing keys and references stay.
-- The defaults fill existing rows and rows added by migrations; the application always sets its own values.
ALTER TABLE role
    ADD COLUMN id         bigint GENERATED ALWAYS AS IDENTITY UNIQUE,
    ADD COLUMN version    int         NOT NULL DEFAULT 0,
    ADD COLUMN created_by varchar(50) NOT NULL DEFAULT 'system',
    ADD COLUMN created_at timestamptz NOT NULL DEFAULT now(),
    ADD COLUMN updated_by varchar(50) NOT NULL DEFAULT 'system',
    ADD COLUMN updated_at timestamptz NOT NULL DEFAULT now();

ALTER TABLE app_user
    ADD COLUMN version    int         NOT NULL DEFAULT 0,
    ADD COLUMN created_by varchar(50) NOT NULL DEFAULT 'system',
    ADD COLUMN created_at timestamptz NOT NULL DEFAULT now(),
    ADD COLUMN updated_by varchar(50) NOT NULL DEFAULT 'system',
    ADD COLUMN updated_at timestamptz NOT NULL DEFAULT now();

ALTER TABLE refresh_token
    ADD COLUMN id         bigint GENERATED ALWAYS AS IDENTITY UNIQUE,
    ADD COLUMN version    int         NOT NULL DEFAULT 0,
    ADD COLUMN created_by varchar(50) NOT NULL DEFAULT 'system',
    ADD COLUMN created_at timestamptz NOT NULL DEFAULT now(),
    ADD COLUMN updated_by varchar(50) NOT NULL DEFAULT 'system',
    ADD COLUMN updated_at timestamptz NOT NULL DEFAULT now();

ALTER TABLE program
    ADD COLUMN id         bigint GENERATED ALWAYS AS IDENTITY UNIQUE,
    ADD COLUMN version    int         NOT NULL DEFAULT 0,
    ADD COLUMN created_by varchar(50) NOT NULL DEFAULT 'system',
    ADD COLUMN created_at timestamptz NOT NULL DEFAULT now(),
    ADD COLUMN updated_by varchar(50) NOT NULL DEFAULT 'system',
    ADD COLUMN updated_at timestamptz NOT NULL DEFAULT now();
