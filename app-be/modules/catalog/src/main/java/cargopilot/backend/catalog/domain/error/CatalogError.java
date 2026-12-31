package cargopilot.backend.catalog.domain.error;

import cargopilot.backend.catalog.domain.model.ConnectionFailure;
import cargopilot.backend.common.error.ErrorCode;

/** Refusals that only this module gives. */
public enum CatalogError implements ErrorCode {
    /** The company is in a state that does not allow this. */
    TENANT_STATE(409, "tenantState"),
    /** The customer is in a state that does not allow this. */
    CUSTOMER_STATE(409, "customerState"),
    /** The database could not be opened. The value of its text is a {@link ConnectionFailure}. */
    CONNECTION_FAILED(409, "connectionFailed"),
    /** The company already has a package on one of these days. */
    SUBSCRIPTION_OVERLAP(409, "subscriptionOverlap"),
    OWN_ACCOUNT(409, "ownAccount"),
    /** A release brought it, so only a release takes it or its buttons away. */
    PROGRAM_OF_PRODUCT(409, "programOfProduct"),
    /** It cannot be deleted while a package has it. */
    PROGRAM_IN_PACKAGE(409, "programInPackage");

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
