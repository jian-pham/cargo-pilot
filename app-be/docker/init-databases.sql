-- One PostgreSQL holds the catalog and one database per company, each with its own user (ADR 0009). Known passwords:
-- development only. Flyway creates the tables when the backend starts.
-- A new volume runs this by itself. It may run again on an old one, and then keeps the data (06-operations/README.md).
\set ON_ERROR_STOP on

SELECT format('CREATE ROLE %I LOGIN PASSWORD %L', name, password)
FROM (VALUES ('cargopilot_catalog', 'catalog-dev-password'),
             ('cargopilot_acme',    'acme-dev-password'),
             ('cargopilot_globex',  'globex-dev-password')) r(name, password)
WHERE NOT EXISTS (SELECT FROM pg_roles WHERE rolname = name) \gexec

-- The compose health check waits for the last one, globex.
SELECT format('CREATE DATABASE %I', name)
FROM (VALUES (1, 'cargopilot_catalog'), (2, 'cargopilot_acme'), (3, 'cargopilot_globex')) d(n, name)
WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = name) ORDER BY n \gexec

-- PostgreSQL lets every user connect to every database until that is taken away. The owner keeps the right.
SELECT format('ALTER DATABASE %1$I OWNER TO %1$I', datname), format('REVOKE ALL ON DATABASE %I FROM PUBLIC', datname)
FROM pg_database WHERE datname IN ('cargopilot_catalog', 'cargopilot_acme', 'cargopilot_globex') \gexec

-- In a volume made before the catalog, the administrator owns the companies' tables. Does nothing in a new one.
\connect cargopilot_acme
SELECT format('ALTER SCHEMA %I OWNER TO cargopilot_acme', nspname) FROM pg_namespace WHERE nspname IN ('common', 'platform', 'master') \gexec
SELECT format('ALTER TABLE %I.%I OWNER TO cargopilot_acme', schemaname, tablename) FROM pg_tables WHERE schemaname IN ('common', 'platform', 'master') \gexec
\connect cargopilot_globex
SELECT format('ALTER SCHEMA %I OWNER TO cargopilot_globex', nspname) FROM pg_namespace WHERE nspname IN ('common', 'platform', 'master') \gexec
SELECT format('ALTER TABLE %I.%I OWNER TO cargopilot_globex', schemaname, tablename) FROM pg_tables WHERE schemaname IN ('common', 'platform', 'master') \gexec
