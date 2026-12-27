-- What the system administrator set for the buttons of a program (02-design/buttons.md): {"groups": [...], "buttons": [...]}. Null as long as all is as the page brings it.
ALTER TABLE program ADD COLUMN buttons jsonb;
COMMENT ON COLUMN program.buttons IS 'Groups and buttons in their order. Of a button that the page brings, only the values that differ.';

-- The first button with a right of its own (V24 of platform). Whoever could save users could make these links, and still can.
INSERT INTO program_control (program_code, code, name, names, sort_order) VALUES
    ('ADM_ORG_USR', 'user:password-link', 'New password link', '{"vi": "Liên kết mật khẩu mới"}', 130);
INSERT INTO starting_role_control (role_code, program_code, control_code)
SELECT role_code, program_code, 'user:password-link' FROM starting_role_control WHERE control_code = 'user:write';
