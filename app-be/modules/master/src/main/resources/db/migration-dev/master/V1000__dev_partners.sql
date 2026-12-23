INSERT INTO trade_partner (code, name, tax_id, address, email, created_by, created_at, updated_by, updated_at)
SELECT code, name || ' (' || current_database() || ')', tax_id, address, email, 'seed', now(), 'seed', now()
FROM (VALUES
    ('BLUEOCEAN', 'Blue Ocean Garments', '0301234567', '12 Nguyen Hue, District 1, Ho Chi Minh City', 'ap@blueocean.example'),
    ('PACIFIC',   'Pacific Retail Inc',  'US-998877',  '500 Harbor Blvd, Los Angeles, CA',          'import@pacific.example'),
    ('SEALINE',   'Sealine Carrier',     'SG-445566',  '8 Marina View, Singapore',                  'billing@sealine.example')
) p(code, name, tax_id, address, email);

INSERT INTO trade_partner (code, name, created_by, created_at, updated_by, updated_at)
SELECT 'SEED-' || lpad(n::text, 4, '0'), 'Seed partner ' || n, 'seed', now(), 'seed', now() FROM generate_series(1, 300) n;
