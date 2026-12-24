-- The screen of options is built (V16 of platform), so it can be named and turned off like every other. No package sells it.
INSERT INTO program (code, name_en, name_vi, sold, created_by, created_at, updated_by, updated_at)
VALUES ('ADM_SYS_OPT', 'Options', 'Tùy chọn', false, 'system', now(), 'system', now());

INSERT INTO program_control (program_code, code, name_en, name_vi, sort_order) VALUES
    ('ADM_SYS_OPT', 'option:read', 'See options', 'Xem tùy chọn', 10),
    ('ADM_SYS_OPT', 'option:write', 'Change options', 'Sửa tùy chọn', 20);
