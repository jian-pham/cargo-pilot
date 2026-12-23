package dev.cargopilot.platform.constant;

import dev.cargopilot.common.error.ErrorCode;

/** Refusals that only this module gives. */
public enum PlatformError implements ErrorCode {
    BAD_CREDENTIALS(401, "badCredentials"),
    BAD_REFRESH_TOKEN(401, "badRefreshToken");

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
