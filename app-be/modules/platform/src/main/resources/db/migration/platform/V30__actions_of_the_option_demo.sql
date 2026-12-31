-- Buttons that confirm, issue and cancel an order of the demo (ADR 0039), on both of its forms. Whoever could save an order can do these too, until a role says otherwise.
INSERT INTO program_control (program_code, code, name, names, sort_order) VALUES
    ('ACC_OPR_DFM', 'demo-form:confirm-order', 'Confirm', '{"vi": "Xác nhận"}', 30),
    ('ACC_OPR_DFM', 'demo-form:issue-order', 'Issue', '{"vi": "Phát hành"}', 40),
    ('ACC_OPR_DFM', 'demo-form:cancel-order', 'Cancel order', '{"vi": "Hủy phiếu"}', 50),
    ('ACC_OPR_DFG', 'demo-lines:confirm-order', 'Confirm', '{"vi": "Xác nhận"}', 30),
    ('ACC_OPR_DFG', 'demo-lines:issue-order', 'Issue', '{"vi": "Phát hành"}', 40),
    ('ACC_OPR_DFG', 'demo-lines:cancel-order', 'Cancel order', '{"vi": "Hủy phiếu"}', 50);
INSERT INTO role_permission (role_code, permission)
SELECT role_code, replace(permission, ':write', action) FROM role_permission CROSS JOIN (VALUES (':confirm-order'), (':issue-order'), (':cancel-order')) AS a (action)
WHERE permission IN ('demo-form:write', 'demo-lines:write');
