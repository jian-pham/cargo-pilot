-- Only to try options on a large screen (V31 of platform). No package has it and the menu does not show it, until a system administrator says so.
INSERT INTO program (code, name, names, url, created_by, created_at, updated_by, updated_at) VALUES
    ('ACC_OPR_DBL', 'Option demo: bill of lading', '{"vi": "Demo opt: vận đơn"}', 'option-demo-bl', 'system', now(), 'system', now());

INSERT INTO program_control (program_code, code, name, names, sort_order) VALUES
    ('ACC_OPR_DBL', 'demo-bl:read', 'Open', '{"vi": "Mở"}', 10),
    ('ACC_OPR_DBL', 'demo-bl:write', 'Save', '{"vi": "Lưu"}', 20);
