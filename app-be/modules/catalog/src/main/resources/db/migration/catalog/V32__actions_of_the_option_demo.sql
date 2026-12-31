-- Buttons that confirm, issue and cancel an order of the demo (ADR 0039, V30 of platform). Whoever could save an order can do these too, until a role says otherwise.
INSERT INTO program_control (program_code, code, name, names, sort_order) VALUES
    ('ACC_OPR_DFM', 'demo-form:confirm-order', 'Confirm', '{"vi": "Xác nhận"}', 30),
    ('ACC_OPR_DFM', 'demo-form:issue-order', 'Issue', '{"vi": "Phát hành"}', 40),
    ('ACC_OPR_DFM', 'demo-form:cancel-order', 'Cancel order', '{"vi": "Hủy phiếu"}', 50),
    ('ACC_OPR_DFG', 'demo-lines:confirm-order', 'Confirm', '{"vi": "Xác nhận"}', 30),
    ('ACC_OPR_DFG', 'demo-lines:issue-order', 'Issue', '{"vi": "Phát hành"}', 40),
    ('ACC_OPR_DFG', 'demo-lines:cancel-order', 'Cancel order', '{"vi": "Hủy phiếu"}', 50);
INSERT INTO starting_role_control (role_code, program_code, control_code)
SELECT role_code, program_code, replace(control_code, ':write', action) FROM starting_role_control CROSS JOIN (VALUES (':confirm-order'), (':issue-order'), (':cancel-order')) AS a (action)
WHERE control_code IN ('demo-form:write', 'demo-lines:write');
