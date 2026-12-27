-- The frontend finds the page of a program by its code, and the code can be changed for every program (02-design/decisions/0033-the-page-is-found-by-the-code.md).
ALTER TABLE program ADD COLUMN alias varchar(30) CHECK (alias ~ '^[A-Z]{3}_[A-Z]{3}_[A-Z]{3}(_0[0-9]{2})?$' AND alias <> code);
-- Deferred, so that two programs can change places in one save.
ALTER TABLE program ADD CONSTRAINT program_alias_key UNIQUE (alias) DEFERRABLE INITIALLY DEFERRED;
COMMENT ON COLUMN program.alias IS 'The code that the system administrator gave to a program of the product. It is shown instead of code, which the database of each company, the rights and the source know.';

-- As before, without the page. An alias stays, as a url does.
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
    UPDATE catalog.program SET own = false, sort_order = NULL, name = NEW.name, names = NEW.names, sold = NEW.sold, active = NEW.active,
        url = COALESCE(url, NEW.url), version = version + 1, updated_by = NEW.updated_by, updated_at = now() WHERE code = NEW.code;
    RETURN NULL;
END $$;

ALTER TABLE program DROP COLUMN page;
