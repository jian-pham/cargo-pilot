-- How the system calculates and decides for a company (ADR 0036). Only what was chosen; anything else follows the product.
ALTER TABLE tenant ADD COLUMN logic jsonb NOT NULL DEFAULT '{}' CHECK (jsonb_typeof(logic) = 'object');
COMMENT ON COLUMN tenant.logic IS 'By the name of the option, all texts, such as {"bill.vat": "PER_RATE"}. A release that removes a choice changes these too.';

ALTER TABLE audit_log DROP CONSTRAINT audit_log_action_check;
ALTER TABLE audit_log ADD CONSTRAINT audit_log_action_check CHECK (action IN (
    'REGISTER', 'CHANGE_TENANT', 'ACTIVATE', 'ACTIVATION_FAILED', 'SUSPEND', 'TEST_CONNECTION', 'CHANGE_CONNECTION',
    'ADD_SUBSCRIPTION', 'CHANGE_LOGIC', 'FIRST_ADMINISTRATOR_LINK',
    'CREATE_CUSTOMER', 'CHANGE_CUSTOMER', 'SUSPEND_CUSTOMER', 'ACTIVATE_CUSTOMER',
    'CREATE_PACKAGE', 'CHANGE_PACKAGE',
    'CREATE_ADMINISTRATOR', 'CHANGE_ADMINISTRATOR', 'ADMINISTRATOR_PASSWORD_LINK',
    'ADD_PROGRAM', 'CHANGE_PROGRAM', 'DELETE_PROGRAM', 'CHANGE_RULES', 'CHANGE_MENU', 'CHANGE_STARTING_ROLE'));
