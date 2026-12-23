-- Development only. The connections are not here: DevelopmentSeed encrypts them with the key of this machine.
INSERT INTO customer (code, name, contact, created_by, created_at, updated_by, updated_at)
VALUES ('DEMO', 'Demo Logistics Group', 'owner@demo.example', 'seed', now(), 'seed', now());

INSERT INTO tenant (code, name, customer_id, country, currency, time_zone, language, state, created_by, created_at, updated_by, updated_at)
SELECT t.code, t.name, c.id, t.country, t.currency, t.time_zone, 'en', 'ACTIVE', 'seed', now(), 'seed', now()
FROM customer c, (VALUES ('acme',   'Acme Forwarding',   'CA', 'CAD', 'America/Toronto'),
                         ('globex', 'Globex Forwarding', 'MX', 'MXN', 'America/Mexico_City')) t(code, name, country, currency, time_zone)
WHERE c.code = 'DEMO';

INSERT INTO package (code, name, max_users, created_by, created_at, updated_by, updated_at)
VALUES ('BASIC', 'Basic', 5, 'seed', now(), 'seed', now()),
       ('PROFESSIONAL', 'Professional', 50, 'seed', now(), 'seed', now());

INSERT INTO package_program (package_id, program_id)
SELECT p.id, g.id FROM package p CROSS JOIN program g;

INSERT INTO subscription (tenant_id, package_id, starts_on, created_by, created_at, updated_by, updated_at)
SELECT t.id, p.id, DATE '2026-01-01', 'seed', now(), 'seed', now()
FROM tenant t JOIN package p ON p.code = CASE t.code WHEN 'acme' THEN 'PROFESSIONAL' ELSE 'BASIC' END;
