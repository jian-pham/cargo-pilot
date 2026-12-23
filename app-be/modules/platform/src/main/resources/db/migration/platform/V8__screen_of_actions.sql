-- The screen of what users did (ADR 0019). Its codes have the form of ADR 0025.
INSERT INTO menu_area (code, name_en, name_vi, sort_order) VALUES ('ADM', 'Administration', 'Quản trị', 90);
INSERT INTO menu_group (menu_area_id, code, name_en, name_vi, sort_order)
SELECT id, 'LOG', 'History', 'Lịch sử', 90 FROM menu_area WHERE code = 'ADM';
INSERT INTO program (code, path, permission, name_en, name_vi, sort_order, menu_group_id)
SELECT 'ADM_LOG_ACT', '/activities', 'activity:read', 'Actions of users', 'Thao tác của người dùng', 10, id FROM menu_group WHERE code = 'LOG';
