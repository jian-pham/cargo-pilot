-- Only to try options that change screens and saves together (ADR 0038). Nobody has them unless a package gives them, and the standard menu does not show them.
INSERT INTO program (menu_group_id, code, name, names, permission, sort_order)
SELECT g.id, p.code, p.name, p.names::jsonb, p.permission, p.sort_order
FROM (VALUES
    ('ACC_OPR_DFM', 'Option demo: form', '{"vi": "Demo opt: form"}', 'demo-form:read', 910),
    ('ACC_OPR_DFG', 'Option demo: form and grid', '{"vi": "Demo opt: form và grid"}', 'demo-lines:read', 920),
    ('ACC_OPR_DGR', 'Option demo: grid', '{"vi": "Demo opt: grid"}', 'demo-grid:read', 930)
) AS p (code, name, names, permission, sort_order)
CROSS JOIN menu_group g JOIN menu_area a ON a.id = g.menu_area_id WHERE a.code = 'ACC' AND g.code = 'OPR';

INSERT INTO program_control (program_code, code, name, names, sort_order) VALUES
    ('ACC_OPR_DFM', 'demo-form:read', 'Open', '{"vi": "Mở"}', 10),
    ('ACC_OPR_DFM', 'demo-form:write', 'Save', '{"vi": "Lưu"}', 20),
    ('ACC_OPR_DFG', 'demo-lines:read', 'Open', '{"vi": "Mở"}', 10),
    ('ACC_OPR_DFG', 'demo-lines:write', 'Save', '{"vi": "Lưu"}', 20),
    ('ACC_OPR_DGR', 'demo-grid:read', 'Open', '{"vi": "Mở"}', 10),
    ('ACC_OPR_DGR', 'demo-grid:write', 'Save', '{"vi": "Lưu"}', 20);
