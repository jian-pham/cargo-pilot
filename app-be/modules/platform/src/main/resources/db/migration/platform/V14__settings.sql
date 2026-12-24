-- What a company or one of its users set differently from the product (02-design/settings.md). Everything else has no row.
CREATE TABLE setting_value (
    id         bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    place      varchar(100) NOT NULL,
    name       varchar(100) NOT NULL,
    login_id   varchar(50)  REFERENCES app_user (login_id),
    value      jsonb        NOT NULL,
    locked     boolean      NOT NULL DEFAULT false,
    version    int          NOT NULL DEFAULT 0,
    created_by varchar(50)  NOT NULL,
    created_at timestamptz  NOT NULL,
    updated_by varchar(50)  NOT NULL,
    updated_at timestamptz  NOT NULL,
    CONSTRAINT one_value_each UNIQUE NULLS NOT DISTINCT (place, name, login_id),
    CONSTRAINT only_the_company_locks CHECK (login_id IS NULL OR NOT locked)
);
COMMENT ON COLUMN setting_value.login_id IS 'Null for the whole company, else the user whose own value it is.';
COMMENT ON COLUMN setting_value.locked IS 'Users follow the company, whatever they set themselves.';
