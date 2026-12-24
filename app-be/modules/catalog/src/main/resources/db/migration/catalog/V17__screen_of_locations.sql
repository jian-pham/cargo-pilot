-- The screen of locations is built (V19 of platform). It is sold with trade partners, and the starting roles have it alike.
INSERT INTO program (code, name, names, created_by, created_at, updated_by, updated_at)
VALUES ('MDM_LOC_LCN', 'Locations', '{"vi": "Địa điểm"}', 'system', now(), 'system', now());

INSERT INTO program_control (program_code, code, name, names, sort_order) VALUES
    ('MDM_LOC_LCN', 'location:read', 'Open', '{"vi": "Mở"}', 10),
    ('MDM_LOC_LCN', 'location:write', 'Save', '{"vi": "Lưu"}', 20);

INSERT INTO package_program (package_id, program_id)
SELECT p.package_id, l.id FROM package_program p JOIN program g ON g.id = p.program_id AND g.code = 'MDM_CMP_PTN' CROSS JOIN program l
WHERE l.code = 'MDM_LOC_LCN';

INSERT INTO starting_role_control (role_code, program_code, control_code)
SELECT role_code, 'MDM_LOC_LCN', replace(control_code, 'partner:', 'location:') FROM starting_role_control WHERE program_code = 'MDM_CMP_PTN';
