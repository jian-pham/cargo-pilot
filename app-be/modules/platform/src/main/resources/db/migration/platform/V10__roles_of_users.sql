-- A user can have several roles, and their rights are added together.
CREATE TABLE user_role (
    user_id bigint NOT NULL REFERENCES app_user,
    role_id bigint NOT NULL REFERENCES role (id),
    PRIMARY KEY (user_id, role_id)
);
CREATE INDEX user_role_role ON user_role (role_id);

INSERT INTO user_role (user_id, role_id) SELECT u.id, r.id FROM app_user u JOIN role r ON r.code = u.role_code;

-- Emptied and kept: an older migration of the sample data, which nobody may edit, still writes it in a new database.
ALTER TABLE app_user ALTER COLUMN role_code DROP NOT NULL;
UPDATE app_user SET role_code = NULL;
COMMENT ON COLUMN app_user.role_code IS 'Not used. The roles of a user are in user_role.';

-- A role of the system has every control there is, also those that a later release adds, so none is listed for it.
ALTER TABLE role ADD COLUMN system boolean NOT NULL DEFAULT false;
UPDATE role SET system = true WHERE code = 'ADMIN';
DELETE FROM role_permission WHERE role_code = 'ADMIN';
