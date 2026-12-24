-- The screen of options is built, so it gets its permissions. ADMIN has them at once, as it has every control.
UPDATE program SET path = '/options', permission = 'option:read' WHERE code = 'ADM_SYS_OPT';

INSERT INTO program_control (program_code, code, name_en, name_vi, sort_order) VALUES
    ('ADM_SYS_OPT', 'option:read', 'See options', 'Xem tùy chọn', 10),
    ('ADM_SYS_OPT', 'option:write', 'Change options', 'Sửa tùy chọn', 20);
