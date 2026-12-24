-- The screens of offices, users and roles are built, so they get their permissions. ADMIN has them at once, as it has every control.
UPDATE program SET path = '/offices', permission = 'office:read' WHERE code = 'ADM_ORG_OFC';
UPDATE program SET path = '/users', permission = 'user:read' WHERE code = 'ADM_ORG_USR';
UPDATE program SET path = '/roles', permission = 'role:read' WHERE code = 'ADM_ORG_ROL';

INSERT INTO program_control (program_code, code, name_en, name_vi, sort_order) VALUES
    ('ADM_ORG_OFC', 'office:read', 'See offices', 'Xem văn phòng', 10),
    ('ADM_ORG_OFC', 'office:write', 'Add and change offices', 'Thêm và sửa văn phòng', 20);
UPDATE program_control SET program_code = 'ADM_ORG_USR' WHERE code IN ('user:read', 'user:write');
UPDATE program_control SET program_code = 'ADM_ORG_ROL' WHERE code IN ('role:read', 'role:write');
