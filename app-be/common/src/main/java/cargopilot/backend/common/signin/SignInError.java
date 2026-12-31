package cargopilot.backend.common.signin;

import cargopilot.backend.common.error.ErrorCode;

/** Why somebody cannot sign in. None of them says more than that, so that nobody learns which logins exist. */
public enum SignInError implements ErrorCode {
    BAD_CREDENTIALS(401, "badCredentials"),
    BAD_REFRESH_TOKEN(401, "badRefreshToken"),
    /** Unknown, used, replaced or too old. */
    BAD_LINK(401, "badLink");

    private final int status;
    private final String code;

    SignInError(int status, String code) {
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
