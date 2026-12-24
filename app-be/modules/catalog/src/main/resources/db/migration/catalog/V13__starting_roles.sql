-- What the roles of a new company may do (02-design/menu-management.md). Without ADMIN, which always has everything.
CREATE TABLE starting_role (
    id         bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    code       varchar(30)  NOT NULL UNIQUE,
    name       varchar(100) NOT NULL,
    version    int          NOT NULL DEFAULT 0,
    created_by varchar(50)  NOT NULL DEFAULT 'system',
    created_at timestamptz  NOT NULL DEFAULT now(),
    updated_by varchar(50)  NOT NULL DEFAULT 'system',
    updated_at timestamptz  NOT NULL DEFAULT now()
);
-- A list inside starting_role, not an object of its own.
CREATE TABLE starting_role_control (
    role_code    varchar(30) NOT NULL REFERENCES starting_role (code),
    program_code varchar(30) NOT NULL,
    control_code varchar(60) NOT NULL,
    PRIMARY KEY (role_code, program_code, control_code),
    FOREIGN KEY (program_code, control_code) REFERENCES program_control (program_code, code)
);
-- What the migrations of platform give these roles until now.
INSERT INTO starting_role (code, name) VALUES ('OPERATOR', 'Operation'), ('ACCOUNTANT', 'Accounting'), ('VIEWER', 'Read only');
INSERT INTO starting_role_control VALUES
    ('OPERATOR', 'MDM_CMP_PTN', 'partner:read'),
    ('OPERATOR', 'MDM_CMP_PTN', 'partner:write'),
    ('ACCOUNTANT', 'MDM_CMP_PTN', 'partner:read'),
    ('VIEWER', 'MDM_CMP_PTN', 'partner:read');

ALTER TABLE audit_log DROP CONSTRAINT audit_log_action_check;
ALTER TABLE audit_log ADD CONSTRAINT audit_log_action_check CHECK (action IN (
    'REGISTER', 'CHANGE_TENANT', 'ACTIVATE', 'ACTIVATION_FAILED', 'SUSPEND', 'TEST_CONNECTION', 'CHANGE_CONNECTION',
    'ADD_SUBSCRIPTION', 'FIRST_ADMINISTRATOR_LINK',
    'CREATE_CUSTOMER', 'CHANGE_CUSTOMER', 'SUSPEND_CUSTOMER', 'ACTIVATE_CUSTOMER',
    'CREATE_PACKAGE', 'CHANGE_PACKAGE',
    'CREATE_ADMINISTRATOR', 'CHANGE_ADMINISTRATOR', 'ADMINISTRATOR_PASSWORD_LINK',
    'CHANGE_PROGRAM', 'CHANGE_MENU', 'CHANGE_STARTING_ROLE'));
