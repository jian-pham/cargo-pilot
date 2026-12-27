-- Logic that the system administrator adds to a save (02-design/logic.md). One row for each saved version of all rules of a program: the latest counts.
CREATE TABLE program_rules (
    id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    program_id  bigint       NOT NULL REFERENCES program (id) ON DELETE CASCADE,
    number      int          NOT NULL CHECK (number > 0),
    rules       jsonb        NOT NULL,
    version     int          NOT NULL DEFAULT 0,
    created_by  varchar(50)  NOT NULL,
    created_at  timestamptz  NOT NULL,
    updated_by  varchar(50)  NOT NULL,
    updated_at  timestamptz  NOT NULL,
    UNIQUE (program_id, number)
);
COMMENT ON TABLE program_rules IS 'Rows are only added, so that an earlier version can be brought back.';
COMMENT ON COLUMN program_rules.rules IS '{"lastId": the highest id of a rule so far, "rules": [...]}';

ALTER TABLE audit_log DROP CONSTRAINT audit_log_action_check;
ALTER TABLE audit_log ADD CONSTRAINT audit_log_action_check CHECK (action IN (
    'REGISTER', 'CHANGE_TENANT', 'ACTIVATE', 'ACTIVATION_FAILED', 'SUSPEND', 'TEST_CONNECTION', 'CHANGE_CONNECTION',
    'ADD_SUBSCRIPTION', 'FIRST_ADMINISTRATOR_LINK',
    'CREATE_CUSTOMER', 'CHANGE_CUSTOMER', 'SUSPEND_CUSTOMER', 'ACTIVATE_CUSTOMER',
    'CREATE_PACKAGE', 'CHANGE_PACKAGE',
    'CREATE_ADMINISTRATOR', 'CHANGE_ADMINISTRATOR', 'ADMINISTRATOR_PASSWORD_LINK',
    'ADD_PROGRAM', 'CHANGE_PROGRAM', 'DELETE_PROGRAM', 'CHANGE_RULES', 'CHANGE_MENU', 'CHANGE_STARTING_ROLE'));
