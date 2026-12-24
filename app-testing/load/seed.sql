-- Fills a company up to 10,000 partners. The name says whose they are, so a mix-up of two companies is seen.
SET search_path TO master;
INSERT INTO trade_partner (code, name, tax_id, address, email, created_by, created_at, updated_by, updated_at)
SELECT 'LOAD-' || lpad(n::text, 5, '0'), 'Load partner ' || n || ' (' || current_database() || ')', '03' || lpad(n::text, 8, '0'),
       n || ' Harbour Street', 'load' || n || '@example.com', 'load', now(), 'load', now()
FROM generate_series(1, 10000 - (SELECT count(*) FROM trade_partner WHERE code NOT LIKE 'LOAD-%' AND code NOT LIKE 'K6-%')) n
ON CONFLICT (code) DO NOTHING;
ANALYZE trade_partner;
