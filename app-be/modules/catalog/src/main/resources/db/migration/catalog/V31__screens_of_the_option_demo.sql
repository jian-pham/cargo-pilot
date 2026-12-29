-- Only to try options (ADR 0038, V29 of platform). No package has them and the menu does not show them, until a system administrator says so.
INSERT INTO program (code, name, names, url, created_by, created_at, updated_by, updated_at) VALUES
    ('ACC_OPR_DFM', 'Option demo: form', '{"vi": "Demo opt: form"}', 'option-demo-form', 'system', now(), 'system', now()),
    ('ACC_OPR_DFG', 'Option demo: form and grid', '{"vi": "Demo opt: form và grid"}', 'option-demo-lines', 'system', now(), 'system', now()),
    ('ACC_OPR_DGR', 'Option demo: grid', '{"vi": "Demo opt: grid"}', 'option-demo-grid', 'system', now(), 'system', now());

INSERT INTO program_control (program_code, code, name, names, sort_order) VALUES
    ('ACC_OPR_DFM', 'demo-form:read', 'Open', '{"vi": "Mở"}', 10),
    ('ACC_OPR_DFM', 'demo-form:write', 'Save', '{"vi": "Lưu"}', 20),
    ('ACC_OPR_DFG', 'demo-lines:read', 'Open', '{"vi": "Mở"}', 10),
    ('ACC_OPR_DFG', 'demo-lines:write', 'Save', '{"vi": "Lưu"}', 20),
    ('ACC_OPR_DGR', 'demo-grid:read', 'Open', '{"vi": "Mở"}', 10),
    ('ACC_OPR_DGR', 'demo-grid:write', 'Save', '{"vi": "Lưu"}', 20);
