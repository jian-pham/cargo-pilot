-- A button of its own on the screen of users (02-design/buttons.md), so that a role can have it or not. Whoever could save users could make these
-- links, and still can.
INSERT INTO program_control (program_code, code, name, names, sort_order) VALUES
    ('ADM_ORG_USR', 'user:password-link', 'New password link', '{"vi": "Liên kết mật khẩu mới"}', 130);
INSERT INTO role_permission (role_code, permission)
SELECT role_code, 'user:password-link' FROM role_permission WHERE permission = 'user:write';
