-- Only to try logic options (ADR 0036, V28 of platform). No package has it and the menu does not show it, until a system administrator says so.
INSERT INTO program (code, name, names, url, created_by, created_at, updated_by, updated_at)
VALUES ('ACC_OPR_TRL', 'Trial bills', '{"vi": "Phiếu thử"}', 'trial-bills', 'system', now(), 'system', now());

INSERT INTO program_control (program_code, code, name, names, sort_order) VALUES
    ('ACC_OPR_TRL', 'trial-bill:read', 'Open', '{"vi": "Mở"}', 10),
    ('ACC_OPR_TRL', 'trial-bill:write', 'Save', '{"vi": "Lưu"}', 20);
