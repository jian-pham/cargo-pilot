-- What the address shows instead of the code of a program (02-design/decisions/0032-the-url-of-a-program.md).
ALTER TABLE program ADD COLUMN url varchar(100)
    CHECK (url ~ '^[a-z0-9]+(-[a-z0-9]+)*(/[a-z0-9]+(-[a-z0-9]+)*)*$' AND url !~ '(^|/)(new|[0-9]+)$');
-- Deferred, so that two programs can change places in one save.
ALTER TABLE program ADD CONSTRAINT program_url_key UNIQUE (url) DEFERRABLE INITIALLY DEFERRED;
COMMENT ON COLUMN program.url IS 'Such as partners, in /u/0/en/partners. The address of a program without one has its code.';

UPDATE program SET url = made.url FROM (VALUES
    ('ADM_LOG_ACT', 'history'),
    ('ADM_MNU_MST', 'menu'),
    ('ADM_MNU_PGM', 'programs'),
    ('ADM_MNU_ROL', 'role-rights'),
    ('ADM_ORG_OFC', 'offices'),
    ('ADM_ORG_ROL', 'roles'),
    ('ADM_ORG_USR', 'users'),
    ('ADM_SYS_OPT', 'options'),
    ('MDM_CMP_PTN', 'partners'),
    ('MDM_LOC_LCN', 'locations')
) AS made (code, url) WHERE program.code = made.code AND NOT program.own;

-- As before. A url that the system administrator gave to a program stays, so a release never fails because of one, and no bookmark breaks.
CREATE OR REPLACE FUNCTION take_over_program() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    IF NEW.own THEN
        RETURN NEW;
    END IF;
    IF EXISTS (SELECT 1 FROM catalog.program WHERE url = NEW.url AND code <> NEW.code) THEN
        NEW.url := NULL;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM catalog.program WHERE code = NEW.code AND own) THEN
        RETURN NEW;
    END IF;
    DELETE FROM catalog.program_control WHERE program_code = NEW.code;
    IF NOT NEW.sold THEN
        DELETE FROM catalog.package_program WHERE program_id = (SELECT id FROM catalog.program WHERE code = NEW.code);
    END IF;
    UPDATE catalog.program SET own = false, sort_order = NULL, name = NEW.name, names = NEW.names, sold = NEW.sold, active = NEW.active, page = NEW.page,
        url = COALESCE(url, NEW.url), version = version + 1, updated_by = NEW.updated_by, updated_at = now() WHERE code = NEW.code;
    RETURN NULL;
END $$;
