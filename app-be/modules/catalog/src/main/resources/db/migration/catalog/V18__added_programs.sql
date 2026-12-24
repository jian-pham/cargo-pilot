-- Programs and buttons that the system administrator adds before a release brings them (02-design/menu-management.md, "Added programs").
ALTER TABLE program
    ADD COLUMN own        boolean NOT NULL DEFAULT false,
    ADD COLUMN sort_order int,
    ADD CONSTRAINT program_own_place CHECK (own = (sort_order IS NOT NULL)),
    ADD CONSTRAINT program_own_sold CHECK (sold OR NOT own);
COMMENT ON COLUMN program.own IS 'True: added on the screen Programs. No database of a company has it.';
COMMENT ON COLUMN program.sort_order IS 'The place in its group. Only of an own one: the others have it in platform.program.';

-- A tick of a starting role waits here while a release replaces the added program by its own.
ALTER TABLE starting_role_control DROP CONSTRAINT starting_role_control_program_code_control_code_fkey;

-- A migration inserts its programs as always. When the code was added on the screen before, the row becomes that of the release and
-- keeps its id, so that packages keep the program. Its buttons go, because the migration inserts its own next.
CREATE FUNCTION take_over_program() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    IF NEW.own OR NOT EXISTS (SELECT 1 FROM catalog.program WHERE code = NEW.code AND own) THEN
        RETURN NEW;
    END IF;
    DELETE FROM catalog.program_control WHERE program_code = NEW.code;
    IF NOT NEW.sold THEN
        DELETE FROM catalog.package_program WHERE program_id = (SELECT id FROM catalog.program WHERE code = NEW.code);
    END IF;
    UPDATE catalog.program SET own = false, sort_order = NULL, name = NEW.name, names = NEW.names, sold = NEW.sold, active = NEW.active,
        version = version + 1, updated_by = NEW.updated_by, updated_at = now() WHERE code = NEW.code;
    RETURN NULL;
END $$;
CREATE TRIGGER take_over_program BEFORE INSERT ON program FOR EACH ROW EXECUTE FUNCTION take_over_program();

-- A button of the release whose code an added program has. The starting roles were given another button, so they lose it.
CREATE FUNCTION take_over_control() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM catalog.program WHERE code = NEW.program_code AND own) THEN
        DELETE FROM catalog.starting_role_control WHERE control_code = NEW.code AND program_code <> NEW.program_code;
        DELETE FROM catalog.program_control c USING catalog.program p WHERE c.code = NEW.code AND p.code = c.program_code AND p.own;
    END IF;
    RETURN NEW;
END $$;
CREATE TRIGGER take_over_control BEFORE INSERT ON program_control FOR EACH ROW EXECUTE FUNCTION take_over_control();

ALTER TABLE audit_log DROP CONSTRAINT audit_log_action_check;
ALTER TABLE audit_log ADD CONSTRAINT audit_log_action_check CHECK (action IN (
    'REGISTER', 'CHANGE_TENANT', 'ACTIVATE', 'ACTIVATION_FAILED', 'SUSPEND', 'TEST_CONNECTION', 'CHANGE_CONNECTION',
    'ADD_SUBSCRIPTION', 'FIRST_ADMINISTRATOR_LINK',
    'CREATE_CUSTOMER', 'CHANGE_CUSTOMER', 'SUSPEND_CUSTOMER', 'ACTIVATE_CUSTOMER',
    'CREATE_PACKAGE', 'CHANGE_PACKAGE',
    'CREATE_ADMINISTRATOR', 'CHANGE_ADMINISTRATOR', 'ADMINISTRATOR_PASSWORD_LINK',
    'ADD_PROGRAM', 'CHANGE_PROGRAM', 'DELETE_PROGRAM', 'CHANGE_MENU', 'CHANGE_STARTING_ROLE'));
