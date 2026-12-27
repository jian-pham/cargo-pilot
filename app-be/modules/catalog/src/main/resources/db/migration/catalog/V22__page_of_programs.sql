-- Which page a program opens is set on the screen Programs (02-design/decisions/0031-the-page-of-a-program-is-data.md).
ALTER TABLE program ADD COLUMN page varchar(200) CHECK (page <> '');
COMMENT ON COLUMN program.page IS 'A name that src/shell/pages.ts of the frontend declares. One that it does not have, or none, is answered with 404.';

UPDATE program SET page = made.page FROM (VALUES
    ('ADM_LOG_ACT', 'modules/platform/history'),
    ('ADM_MNU_MST', 'modules/platform/menu'),
    ('ADM_MNU_PGM', 'modules/platform/menu/programs'),
    ('ADM_MNU_ROL', 'modules/platform/roles'),
    ('ADM_ORG_OFC', 'modules/platform/offices'),
    ('ADM_ORG_ROL', 'modules/platform/roles'),
    ('ADM_ORG_USR', 'modules/platform/users'),
    ('ADM_SYS_OPT', 'modules/platform/options'),
    ('MDM_CMP_PTN', 'modules/master/partner'),
    ('MDM_LOC_LCN', 'modules/master/location')
) AS made (code, page) WHERE program.code = made.code AND NOT program.own;

-- As before, and the page of the release counts too.
CREATE OR REPLACE FUNCTION take_over_program() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    IF NEW.own OR NOT EXISTS (SELECT 1 FROM catalog.program WHERE code = NEW.code AND own) THEN
        RETURN NEW;
    END IF;
    DELETE FROM catalog.program_control WHERE program_code = NEW.code;
    IF NOT NEW.sold THEN
        DELETE FROM catalog.package_program WHERE program_id = (SELECT id FROM catalog.program WHERE code = NEW.code);
    END IF;
    UPDATE catalog.program SET own = false, sort_order = NULL, name = NEW.name, names = NEW.names, sold = NEW.sold, active = NEW.active, page = NEW.page,
        version = version + 1, updated_by = NEW.updated_by, updated_at = now() WHERE code = NEW.code;
    RETURN NULL;
END $$;
