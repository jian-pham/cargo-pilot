package cargopilot.backend.platform.domain.error;

import cargopilot.backend.common.error.ErrorCode;

/** Refusals that only this module gives. */
public enum PlatformError implements ErrorCode {
    /** The company has an active administrator, who adds the others. We only help that one back in. */
    ADMINISTRATOR_EXISTS(409, "administratorExists"),
    /** The login belongs to somebody without the role ADMIN, or to somebody inactive. */
    NOT_ADMINISTRATOR(409, "notAdministrator"),
    /** Nobody changes or deletes ADMIN. */
    ROLE_IS_SYSTEM(409, "roleIsSystem"),
    ROLE_IN_USE(409, "roleInUse"),
    /** The caller lacks a right that they try to give to a role or a user. */
    NOT_YOURS_TO_GIVE(409, "notYoursToGive"),
    /** The value of its text is the most active users the package allows. */
    USER_LIMIT_REACHED(409, "userLimitReached"),
    USER_INACTIVE(409, "userInactive"),
    /** The value of its text is how many active users the office has. */
    OFFICE_IN_USE(409, "officeInUse"),
    /** The company decided this one for all its users. */
    SETTING_LOCKED(409, "settingLocked"),
    /** The value of its text is the code of that company. */
    FILE_OF_ANOTHER_COMPANY(409, "fileOfAnotherCompany");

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
