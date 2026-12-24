-- One main name, and the names in other languages as JSON (ADR 0028). A new language then needs no column.
ALTER TABLE program RENAME COLUMN name_en TO name;
ALTER TABLE program ADD COLUMN names jsonb NOT NULL DEFAULT '{}' CHECK (jsonb_typeof(names) = 'object');
UPDATE program SET names = jsonb_build_object('vi', name_vi);
ALTER TABLE program DROP COLUMN name_vi;
COMMENT ON COLUMN program.names IS 'By language, such as {"vi": "..."}. A language that is not here reads name.';

ALTER TABLE program_control RENAME COLUMN name_en TO name;
ALTER TABLE program_control ADD COLUMN names jsonb NOT NULL DEFAULT '{}' CHECK (jsonb_typeof(names) = 'object');
UPDATE program_control SET names = jsonb_build_object('vi', name_vi);
ALTER TABLE program_control DROP COLUMN name_vi;

ALTER TABLE menu_setting RENAME COLUMN name_en TO name;
ALTER TABLE menu_setting ADD COLUMN names jsonb CHECK (jsonb_typeof(names) = 'object');
UPDATE menu_setting SET names = jsonb_build_object('vi', name_vi) WHERE name_vi IS NOT NULL;
ALTER TABLE menu_setting DROP COLUMN name_vi;
COMMENT ON COLUMN menu_setting.names IS 'Only the languages that differ from the product.';
