-- Development only: known passwords. Never on the production location list.
CREATE EXTENSION IF NOT EXISTS pgcrypto;

INSERT INTO app_user (login_id, password_hash, display_name, role_code)
SELECT login_id, crypt('cargopilot', gen_salt('bf', 10)), display_name, role_code
FROM (VALUES ('admin', 'Administrator', 'ADMIN'), ('ops', 'Olivia Operation', 'OPERATOR'),
             ('acc', 'Adam Accounting', 'ACCOUNTANT'), ('viewer', 'Vera Viewer', 'VIEWER')) u(login_id, display_name, role_code);

