-- Development only: a known password. Never on the production location list.
CREATE EXTENSION IF NOT EXISTS pgcrypto;

INSERT INTO system_account (login_id, password_hash, display_name, created_by, created_at, updated_by, updated_at)
VALUES ('sysadmin', crypt('cargopilot', gen_salt('bf', 10)), 'System Administrator', 'seed', now(), 'seed', now());
