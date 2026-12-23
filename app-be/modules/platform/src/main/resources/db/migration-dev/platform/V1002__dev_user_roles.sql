-- V1000 writes the column that V10 replaced. In a database that was older than V10 there is nothing left to move.
INSERT INTO user_role (user_id, role_id) SELECT u.id, r.id FROM app_user u JOIN role r ON r.code = u.role_code;
UPDATE app_user SET role_code = NULL;
