-- The standard menu, and programs that can be turned off (02-design/menu-management.md).

-- Until now only what a package sells was here. Now it is every program that is built, because each can be named and turned off.
ALTER TABLE program RENAME COLUMN name TO name_en;
ALTER TABLE program
    ADD COLUMN name_vi varchar(100),
    ADD COLUMN sold    boolean NOT NULL DEFAULT true,
    ADD COLUMN active  boolean NOT NULL DEFAULT true;
COMMENT ON COLUMN program.sold IS 'False: every company has it, whatever its package.';
COMMENT ON COLUMN program.active IS 'False: out of every menu, and its calls are refused, in every company.';
UPDATE program SET name_vi = 'Đối tác' WHERE code = 'MDM_CMP_PTN';
ALTER TABLE program ALTER COLUMN name_vi SET NOT NULL;

INSERT INTO program (code, name_en, name_vi, sold, created_by, created_at, updated_by, updated_at)
SELECT code, name_en, name_vi, false, 'system', now(), 'system', now() FROM (VALUES
    ('ADM_ORG_OFC', 'Offices', 'Văn phòng'),
    ('ADM_ORG_USR', 'Users', 'Người dùng'),
    ('ADM_ORG_ROL', 'Roles', 'Vai trò'),
    ('ADM_MNU_MST', 'Master menu', 'Menu chuẩn'),
    ('ADM_MNU_PGM', 'Programs', 'Màn hình'),
    ('ADM_MNU_ROL', 'Menu rights of roles', 'Quyền menu của vai trò'),
    ('ADM_LOG_ACT', 'Actions of users', 'Thao tác của người dùng')
) p (code, name_en, name_vi);

-- The buttons of each program, the same list as program_control of platform. The application compares the two when it starts.
CREATE TABLE program_control (
    id           bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    program_code varchar(30)  NOT NULL REFERENCES program (code),
    code         varchar(60)  NOT NULL UNIQUE,
    name_en      varchar(100) NOT NULL,
    name_vi      varchar(100) NOT NULL,
    sort_order   int          NOT NULL,
    version      int          NOT NULL DEFAULT 0,
    created_by   varchar(50)  NOT NULL DEFAULT 'system',
    created_at   timestamptz  NOT NULL DEFAULT now(),
    updated_by   varchar(50)  NOT NULL DEFAULT 'system',
    updated_at   timestamptz  NOT NULL DEFAULT now(),
    UNIQUE (program_code, code)
);
INSERT INTO program_control (program_code, code, name_en, name_vi, sort_order) VALUES
    ('MDM_CMP_PTN', 'partner:read', 'Open', 'Mở', 10),
    ('MDM_CMP_PTN', 'partner:write', 'Save', 'Lưu', 20),
    ('ADM_ORG_OFC', 'office:read', 'See offices', 'Xem văn phòng', 10),
    ('ADM_ORG_OFC', 'office:write', 'Add and change offices', 'Thêm và sửa văn phòng', 20),
    ('ADM_ORG_USR', 'user:read', 'See users', 'Xem người dùng', 110),
    ('ADM_ORG_USR', 'user:write', 'Add and change users', 'Thêm và sửa người dùng', 120),
    ('ADM_ORG_ROL', 'role:read', 'See roles', 'Xem vai trò', 210),
    ('ADM_ORG_ROL', 'role:write', 'Add and change roles', 'Thêm và sửa vai trò', 220),
    ('ADM_MNU_MST', 'menu:read', 'See the menu and the programs', 'Xem menu và các màn hình', 10),
    ('ADM_MNU_MST', 'menu:write', 'Change the menu', 'Thay đổi menu', 20),
    ('ADM_LOG_ACT', 'activity:read', 'See what users did', 'Xem thao tác của người dùng', 310);

-- The same shape as menu_setting of platform.
CREATE TABLE menu_setting (
    id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    kind        varchar(10)  NOT NULL CHECK (kind IN ('AREA', 'GROUP', 'PROGRAM')),
    code        varchar(30)  NOT NULL,
    parent_code varchar(30),
    name_en     varchar(100),
    name_vi     varchar(100),
    icon        varchar(50),
    sort_order  int,
    hidden      boolean,
    version     int          NOT NULL DEFAULT 0,
    created_by  varchar(50)  NOT NULL,
    created_at  timestamptz  NOT NULL,
    updated_by  varchar(50)  NOT NULL,
    updated_at  timestamptz  NOT NULL,
    UNIQUE (kind, code),
    CHECK (kind <> 'AREA' OR parent_code IS NULL),
    CHECK (kind = 'AREA' OR icon IS NULL)
);
COMMENT ON TABLE menu_setting IS 'Null in a column means: as the product. A code that starts with S_ is an area or group of the standard itself.';

ALTER TABLE audit_log DROP CONSTRAINT audit_log_action_check;
ALTER TABLE audit_log ADD CONSTRAINT audit_log_action_check CHECK (action IN (
    'REGISTER', 'CHANGE_TENANT', 'ACTIVATE', 'ACTIVATION_FAILED', 'SUSPEND', 'TEST_CONNECTION', 'CHANGE_CONNECTION',
    'ADD_SUBSCRIPTION', 'FIRST_ADMINISTRATOR_LINK',
    'CREATE_CUSTOMER', 'CHANGE_CUSTOMER', 'SUSPEND_CUSTOMER', 'ACTIVATE_CUSTOMER',
    'CREATE_PACKAGE', 'CHANGE_PACKAGE',
    'CREATE_ADMINISTRATOR', 'CHANGE_ADMINISTRATOR', 'ADMINISTRATOR_PASSWORD_LINK',
    'CHANGE_PROGRAM', 'CHANGE_MENU'));
