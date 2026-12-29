-- Development only: the two sample companies can open the screens that show what options do.
INSERT INTO package_program (package_id, program_id)
SELECT p.id, g.id FROM package p CROSS JOIN program g WHERE g.code IN ('ACC_OPR_DFM', 'ACC_OPR_DFG', 'ACC_OPR_DGR') AND p.code IN ('BASIC', 'PROFESSIONAL')
ON CONFLICT DO NOTHING;

INSERT INTO menu_setting (kind, code, hidden, created_by, created_at, updated_by, updated_at)
SELECT 'PROGRAM', code, false, 'seed', now(), 'seed', now() FROM (VALUES ('ACC_OPR_DFM'), ('ACC_OPR_DFG'), ('ACC_OPR_DGR')) AS p (code)
ON CONFLICT (kind, code) DO UPDATE SET hidden = false, version = menu_setting.version + 1 WHERE menu_setting.hidden IS NULL;
