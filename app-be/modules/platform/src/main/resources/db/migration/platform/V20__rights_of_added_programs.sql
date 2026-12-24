-- A role can be given a button of a program that only the catalog knows (02-design/menu-management.md, "Added programs"). Nothing about
-- that program is copied into this database, so the key cannot stay. The service accepts only what exists, and a code that does not
-- is no right.
ALTER TABLE role_permission DROP CONSTRAINT role_permission_control;
ALTER TABLE role_permission ADD CONSTRAINT role_permission_form CHECK (permission ~ '^[a-z][a-z-]*:[a-z][a-z-]*$');
