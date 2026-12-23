-- Where users work. The clock of the office is the one its users see. time_zone is an IANA name, never an offset.
CREATE TABLE office (
    id         bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    code       varchar(20)  NOT NULL UNIQUE,
    name       varchar(100) NOT NULL,
    time_zone  varchar(50)  NOT NULL,
    version    int          NOT NULL DEFAULT 0,
    created_by varchar(50)  NOT NULL DEFAULT 'system',
    created_at timestamptz  NOT NULL DEFAULT now(),
    updated_by varchar(50)  NOT NULL DEFAULT 'system',
    updated_at timestamptz  NOT NULL DEFAULT now()
);

-- Every user has an office, so a tenant starts with one.
INSERT INTO office (code, name, time_zone) VALUES ('MAIN', 'Main office', 'UTC');

ALTER TABLE app_user ADD COLUMN office_code varchar(20) NOT NULL DEFAULT 'MAIN' REFERENCES office (code);
