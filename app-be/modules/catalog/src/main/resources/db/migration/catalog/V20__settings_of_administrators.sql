-- One table for all that a system administrator sets differently from the product, as platform.setting_value is for a company's users
-- (02-design/settings.md). The shortcuts were a column of the account.
CREATE TABLE system_setting (
    id         bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    login_id   varchar(50)  NOT NULL REFERENCES system_account (login_id),
    name       varchar(100) NOT NULL,
    value      jsonb        NOT NULL,
    version    int          NOT NULL DEFAULT 0,
    created_by varchar(50)  NOT NULL,
    created_at timestamptz  NOT NULL,
    updated_by varchar(50)  NOT NULL,
    updated_at timestamptz  NOT NULL,
    UNIQUE (login_id, name)
);
COMMENT ON COLUMN system_setting.name IS 'Such as shortcuts or animations. A setting that is as in the product has no row.';

INSERT INTO system_setting (login_id, name, value, created_by, created_at, updated_by, updated_at)
SELECT login_id, 'shortcuts', shortcuts, login_id, now(), login_id, now() FROM system_account WHERE shortcuts IS NOT NULL;

ALTER TABLE system_account DROP COLUMN shortcuts;
