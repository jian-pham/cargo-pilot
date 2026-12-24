-- What a company changed in its menu (02-design/menu-management.md). Everything it did not touch has no row and follows the standard.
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
COMMENT ON TABLE menu_setting IS 'Null in a column means: as the standard. A code that starts with X_ is an area or group of the company itself.';

-- The three screens of the menu are built. ADMIN has their permissions at once, as it has every control.
UPDATE program SET path = '/menu', permission = 'menu:read' WHERE code = 'ADM_MNU_MST';
UPDATE program SET path = '/programs', permission = 'menu:read' WHERE code = 'ADM_MNU_PGM';
UPDATE program SET path = '/menu-roles', permission = 'role:read' WHERE code = 'ADM_MNU_ROL';

INSERT INTO program_control (program_code, code, name_en, name_vi, sort_order) VALUES
    ('ADM_MNU_MST', 'menu:read', 'See the menu and the programs', 'Xem menu và các màn hình', 10),
    ('ADM_MNU_MST', 'menu:write', 'Change the menu', 'Thay đổi menu', 20);
