-- Only to try options on a large screen (ADR 0038). Nobody has it unless a package gives it, and the standard menu does not show it.
INSERT INTO program (menu_group_id, code, name, names, permission, sort_order)
SELECT g.id, 'ACC_OPR_DBL', 'Option demo: bill of lading', '{"vi": "Demo opt: vận đơn"}', 'demo-bl:read', 940
FROM menu_group g JOIN menu_area a ON a.id = g.menu_area_id WHERE a.code = 'ACC' AND g.code = 'OPR';

INSERT INTO program_control (program_code, code, name, names, sort_order) VALUES
    ('ACC_OPR_DBL', 'demo-bl:read', 'Open', '{"vi": "Mở"}', 10),
    ('ACC_OPR_DBL', 'demo-bl:write', 'Save', '{"vi": "Lưu"}', 20);
