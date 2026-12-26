-- The standard menu says which programs are shown, and how (02-design/menu-management.md, "What a program is, and how it is shown").

-- From now on a program is out of the menu until the standard shows it. Those that companies see today stay in sight. The programs of
-- administration need no row: nothing hides them.
INSERT INTO menu_setting (kind, code, hidden, created_by, created_at, updated_by, updated_at)
SELECT 'PROGRAM', code, false, 'system', now(), 'system', now() FROM program
WHERE code NOT IN ('ADM_ORG_OFC', 'ADM_ORG_USR', 'ADM_ORG_ROL', 'ADM_MNU_MST', 'ADM_MNU_PGM', 'ADM_MNU_ROL')
ON CONFLICT (kind, code) DO UPDATE SET hidden = false, version = menu_setting.version + 1 WHERE menu_setting.hidden IS NULL;

-- A group and a program may have an icon too.
ALTER TABLE menu_setting DROP CONSTRAINT menu_setting_check1;

-- The code of an added program can be changed while no package has it.
ALTER TABLE program_control DROP CONSTRAINT program_control_program_code_fkey;
ALTER TABLE program_control ADD CONSTRAINT program_control_program_code_fkey FOREIGN KEY (program_code) REFERENCES program (code) ON UPDATE CASCADE;

COMMENT ON COLUMN program.name IS 'The main name, set on the screen Programs. The menu may have another one, in menu_setting.';
