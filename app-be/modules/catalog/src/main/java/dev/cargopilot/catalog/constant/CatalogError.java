package dev.cargopilot.catalog.constant;

import dev.cargopilot.common.error.ErrorCode;

/** Refusals that only this module gives. */
public enum CatalogError implements ErrorCode {
    /** The company is in a state that does not allow this. */
    TENANT_STATE(409, "tenantState"),
    /** The new database of an active company could not be opened, so the company stays where it was. */
    CONNECTION_FAILED(409, "connectionFailed"),
    OWN_ACCOUNT(409, "ownAccount"),
    LAST_ADMINISTRATOR(409, "lastAdministrator");

    private final int status;
    private final String code;

    CatalogError(int status, String code) {
        this.status = status;
        this.code = code;
    }

    @Override
    public int status() {
        return status;
    }

    @Override
    public String code() {
        return code;
    }
}
