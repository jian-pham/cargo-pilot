-- Revoking every session of a user looks them up by user (ADR 0008).
CREATE INDEX refresh_token_user ON refresh_token (user_id);

INSERT INTO role_permission SELECT code, 'user:write' FROM role WHERE code = 'ADMIN';
