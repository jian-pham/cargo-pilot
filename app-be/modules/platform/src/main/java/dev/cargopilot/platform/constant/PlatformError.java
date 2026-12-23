package dev.cargopilot.platform.constant;

import dev.cargopilot.common.error.ErrorCode;

/** Refusals that only this module gives. */
public enum PlatformError implements ErrorCode {
    /** The company has an active administrator, who adds the others. We only help that one back in. */
    ADMINISTRATOR_EXISTS(409, "administratorExists"),
    /** The login belongs to somebody without the role ADMIN, or to somebody inactive. */
    NOT_ADMINISTRATOR(409, "notAdministrator");

    private final int status;
    private final String code;

    PlatformError(int status, String code) {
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
