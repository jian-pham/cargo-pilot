-- The screens of offices, users and roles, and the rights to offices. ADMIN has them at once, as it has every control.
INSERT INTO menu_group (menu_area_id, code, name_en, name_vi, sort_order)
SELECT id, 'ORG', 'Organisation', 'Tổ chức', 10 FROM menu_area WHERE code = 'ADM';

INSERT INTO program (code, path, permission, name_en, name_vi, sort_order, menu_group_id)
SELECT s.code, s.path, s.permission, s.name_en, s.name_vi, s.sort_order, g.id
FROM (VALUES ('ADM_ORG_OFC', '/offices', 'office:read', 'Offices', 'Văn phòng', 10),
             ('ADM_ORG_USR', '/users', 'user:read', 'Users', 'Người dùng', 20),
             ('ADM_ORG_ROL', '/roles', 'role:read', 'Roles', 'Vai trò', 30)) s(code, path, permission, name_en, name_vi, sort_order),
     menu_group g JOIN menu_area a ON a.id = g.menu_area_id
WHERE a.code = 'ADM' AND g.code = 'ORG';

INSERT INTO program_control (program_code, code, name_en, name_vi, sort_order) VALUES
    ('ADM_ORG_OFC', 'office:read', 'See offices', 'Xem văn phòng', 10),
    ('ADM_ORG_OFC', 'office:write', 'Add and change offices', 'Thêm và sửa văn phòng', 20);
UPDATE program_control SET program_code = 'ADM_ORG_USR' WHERE code IN ('user:read', 'user:write');
UPDATE program_control SET program_code = 'ADM_ORG_ROL' WHERE code IN ('role:read', 'role:write');
