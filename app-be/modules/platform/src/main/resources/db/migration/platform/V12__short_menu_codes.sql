-- The codes of ADR 0025: area, group and screen in three letters each. The controls of the screen follow by their key.
UPDATE program SET code = 'MDM_CMP_PTN' WHERE code = 'PARTNER';
UPDATE menu_area SET code = 'MDM' WHERE code = 'MASTER';
UPDATE menu_group SET code = 'CMP' WHERE code = 'COMPANIES';

-- Two areas may each have a group MST.
ALTER TABLE menu_group DROP CONSTRAINT menu_group_code_key;
ALTER TABLE menu_group ADD CONSTRAINT menu_group_code UNIQUE (menu_area_id, code);
