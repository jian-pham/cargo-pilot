-- The configuration file of the options and its backups (02-design/settings-file.md).
CREATE TABLE option_version (
    id         bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    number     int          NOT NULL,
    version    int          NOT NULL DEFAULT 0,
    created_by varchar(50)  NOT NULL,
    created_at timestamptz  NOT NULL,
    updated_by varchar(50)  NOT NULL,
    updated_at timestamptz  NOT NULL
);
COMMENT ON TABLE option_version IS 'One row. Each change of an option of the company locks it and adds one to number.';
CREATE UNIQUE INDEX option_version_one_row ON option_version ((true));
INSERT INTO option_version (number, created_by, created_at, updated_by, updated_at) VALUES (0, 'system', now(), 'system', now());

CREATE TABLE option_backup (
    id         bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    kind       varchar(10)  NOT NULL CHECK (kind IN ('WEEK', 'MONTH')),
    period     date         NOT NULL,
    content    jsonb        NOT NULL,
    version    int          NOT NULL DEFAULT 0,
    created_by varchar(50)  NOT NULL,
    created_at timestamptz  NOT NULL,
    updated_by varchar(50)  NOT NULL,
    updated_at timestamptz  NOT NULL,
    CONSTRAINT one_backup_each UNIQUE (kind, period)
);
COMMENT ON COLUMN option_backup.period IS 'The first day of the week or month that had ended, in the time zone of the company.';
