-- The log keeps every change by a system administrator, not only those of a company.
ALTER TABLE audit_log DROP CONSTRAINT audit_log_action_check;
ALTER TABLE audit_log ADD CONSTRAINT audit_log_action_check CHECK (action IN (
    'REGISTER', 'CHANGE_TENANT', 'ACTIVATE', 'ACTIVATION_FAILED', 'SUSPEND', 'TEST_CONNECTION', 'CHANGE_CONNECTION',
    'ADD_SUBSCRIPTION', 'FIRST_ADMINISTRATOR_LINK',
    'CREATE_CUSTOMER', 'CHANGE_CUSTOMER', 'SUSPEND_CUSTOMER', 'ACTIVATE_CUSTOMER',
    'CREATE_PACKAGE', 'CHANGE_PACKAGE',
    'CREATE_ADMINISTRATOR', 'CHANGE_ADMINISTRATOR', 'ADMINISTRATOR_PASSWORD_LINK'));

-- Empty for a change of a customer, a package or an administrator: the values then say which one.
ALTER TABLE audit_log ALTER COLUMN tenant_code DROP NOT NULL;
