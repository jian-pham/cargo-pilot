-- Development only: the two sample companies can try logic options. In a new database V1000 did the first part already.
INSERT INTO package_program (package_id, program_id)
SELECT p.id, g.id FROM package p CROSS JOIN program g WHERE g.code = 'ACC_OPR_TRL' AND p.code IN ('BASIC', 'PROFESSIONAL')
ON CONFLICT DO NOTHING;

INSERT INTO menu_setting (kind, code, hidden, created_by, created_at, updated_by, updated_at)
VALUES ('PROGRAM', 'ACC_OPR_TRL', false, 'seed', now(), 'seed', now())
ON CONFLICT (kind, code) DO UPDATE SET hidden = false, version = menu_setting.version + 1 WHERE menu_setting.hidden IS NULL;
