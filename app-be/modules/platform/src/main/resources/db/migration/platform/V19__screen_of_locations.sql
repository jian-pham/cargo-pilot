-- The screen of locations is built, so it gets its permissions. ADMIN has them at once, as it has every control.
UPDATE program SET path = '/locations', permission = 'location:read' WHERE code = 'MDM_LOC_LCN';

INSERT INTO program_control (program_code, code, name, names, sort_order) VALUES
    ('MDM_LOC_LCN', 'location:read', 'Open', '{"vi": "Mở"}', 10),
    ('MDM_LOC_LCN', 'location:write', 'Save', '{"vi": "Lưu"}', 20);

-- Whoever works with trade partners works with locations, in roles that a company made itself too (02-design/locations.md).
INSERT INTO role_permission (role_code, permission)
SELECT role_code, replace(permission, 'partner:', 'location:') FROM role_permission WHERE permission IN ('partner:read', 'partner:write');
