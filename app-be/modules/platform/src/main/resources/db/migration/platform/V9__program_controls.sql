-- What can be allowed on a screen: opening it, a button, or a part of it. Defined by the product, never by a company. The access
-- rules, the roles and the buttons of the frontend name it by its code.
CREATE TABLE program_control (
    id           bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    program_code varchar(30)  REFERENCES program (code) ON UPDATE CASCADE,
    code         varchar(60)  NOT NULL UNIQUE CHECK (code ~ '^[a-z][a-z-]*:[a-z][a-z-]*$'),
    name_en      varchar(100) NOT NULL,
    name_vi      varchar(100) NOT NULL,
    sort_order   int          NOT NULL,
    version      int          NOT NULL DEFAULT 0,
    created_by   varchar(50)  NOT NULL DEFAULT 'system',
    created_at   timestamptz  NOT NULL DEFAULT now(),
    updated_by   varchar(50)  NOT NULL DEFAULT 'system',
    updated_at   timestamptz  NOT NULL DEFAULT now()
);
COMMENT ON COLUMN program_control.program_code IS 'Null while there is no screen for it yet. The migration that adds the screen sets it.';

-- The screen of actions comes with V8. It may be missing here, because the right to it is older (V7).
INSERT INTO program_control (program_code, code, name_en, name_vi, sort_order) VALUES
    ('PARTNER', 'partner:read', 'Open', 'Mở', 10),
    ('PARTNER', 'partner:write', 'Save', 'Lưu', 20),
    (NULL, 'user:read', 'See users', 'Xem người dùng', 110),
    (NULL, 'user:write', 'Add and change users', 'Thêm và sửa người dùng', 120),
    (NULL, 'role:read', 'See roles', 'Xem vai trò', 210),
    (NULL, 'role:write', 'Add and change roles', 'Thêm và sửa vai trò', 220),
    ((SELECT code FROM program WHERE permission = 'activity:read'), 'activity:read', 'See what users did', 'Xem thao tác của người dùng', 310);

-- Every right that a role can have until now is above. One that is not stops this migration: better than losing it.
ALTER TABLE role_permission
    ADD CONSTRAINT role_permission_control FOREIGN KEY (permission) REFERENCES program_control (code) ON UPDATE CASCADE;
