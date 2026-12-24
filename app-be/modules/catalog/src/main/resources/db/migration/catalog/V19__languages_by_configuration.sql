-- Which languages there are is configured (ADR 0029), so that a new one needs no migration. The backend checks it before it stores one.
ALTER TABLE tenant DROP CONSTRAINT tenant_language_check;
