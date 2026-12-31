package cargopilot.backend.catalog.domain.model;

/** What a system administrator did. The database has the same list as a check of audit_log. */
public enum AuditAction {
    // To a company
    REGISTER, CHANGE_TENANT, ACTIVATE, ACTIVATION_FAILED, SUSPEND, TEST_CONNECTION, CHANGE_CONNECTION, ADD_SUBSCRIPTION, CHANGE_LOGIC, FIRST_ADMINISTRATOR_LINK,
    // To a customer, a package, a program, the standard menu or an administrator: these name no company
    CREATE_CUSTOMER, CHANGE_CUSTOMER, SUSPEND_CUSTOMER, ACTIVATE_CUSTOMER,
    CREATE_PACKAGE, CHANGE_PACKAGE,
    ADD_PROGRAM, CHANGE_PROGRAM, DELETE_PROGRAM, CHANGE_RULES, CHANGE_MENU, CHANGE_STARTING_ROLE,
    CREATE_ADMINISTRATOR, CHANGE_ADMINISTRATOR, ADMINISTRATOR_PASSWORD_LINK
}
