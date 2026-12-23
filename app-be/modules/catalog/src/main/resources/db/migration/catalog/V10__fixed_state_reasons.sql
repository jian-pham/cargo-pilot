-- The reason of a failed activation is one of a few, never the words of the driver, which name hosts and users.
UPDATE tenant SET state_reason = 'OTHER' WHERE state_reason IS NOT NULL;
ALTER TABLE tenant ADD CONSTRAINT tenant_state_reason_check
    CHECK (state_reason IN ('NOT_REACHABLE', 'SIGN_IN_REFUSED', 'DATABASE_MISSING', 'NO_RIGHT_TO_CREATE', 'OTHER'));
