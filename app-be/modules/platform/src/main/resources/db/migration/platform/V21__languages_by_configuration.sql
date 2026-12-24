-- Which languages there are is configured (ADR 0029), so that a new one needs no migration. The backend checks it before it stores one.
ALTER TABLE app_user DROP CONSTRAINT app_user_language_check;
