-- What "Partner group" starts with, decided by the owner on 2026-12-28. A company renames, orders and hides them, and adds its own.
-- A code that a company added itself before becomes one of the product, and keeps its name.
INSERT INTO choice (list_code, code, name, names, sort_order, product, created_by, created_at, updated_by, updated_at) VALUES
    ('partner-group', 'DIRECT', 'Direct customer', '{"vi": "Khách trực tiếp"}', 10, true, 'system', now(), 'system', now()),
    ('partner-group', 'FORWARDER', 'Forwarder', '{"vi": "Forwarder"}', 20, true, 'system', now(), 'system', now()),
    ('partner-group', 'AGENT', 'Overseas agent', '{"vi": "Đại lý nước ngoài"}', 30, true, 'system', now(), 'system', now()),
    ('partner-group', 'CARRIER', 'Carrier', '{"vi": "Hãng vận chuyển"}', 40, true, 'system', now(), 'system', now()),
    ('partner-group', 'VENDOR', 'Other vendor', '{"vi": "Nhà cung cấp khác"}', 50, true, 'system', now(), 'system', now())
ON CONFLICT (list_code, code) DO UPDATE SET product = true;
