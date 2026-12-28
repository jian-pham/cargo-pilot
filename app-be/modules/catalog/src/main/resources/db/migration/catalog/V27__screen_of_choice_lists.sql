-- The screen of choice lists is built (V25 of platform). No package sells it: every company has it.
INSERT INTO program (code, name, names, url, sold, created_by, created_at, updated_by, updated_at)
VALUES ('ADM_SYS_MCD', 'Choice lists', '{"vi": "Danh sách lựa chọn"}', 'choice-lists', false, 'system', now(), 'system', now());

INSERT INTO program_control (program_code, code, name, names, sort_order) VALUES
    ('ADM_SYS_MCD', 'choice-list:read', 'See choice lists', '{"vi": "Xem danh sách lựa chọn"}', 10),
    ('ADM_SYS_MCD', 'choice-list:write', 'Change choice lists', '{"vi": "Sửa danh sách lựa chọn"}', 20);

-- Shown in the standard menu, unless the system administrator has decided that already.
INSERT INTO menu_setting (kind, code, hidden, created_by, created_at, updated_by, updated_at)
VALUES ('PROGRAM', 'ADM_SYS_MCD', false, 'system', now(), 'system', now())
ON CONFLICT (kind, code) DO UPDATE SET hidden = false, version = menu_setting.version + 1 WHERE menu_setting.hidden IS NULL;
