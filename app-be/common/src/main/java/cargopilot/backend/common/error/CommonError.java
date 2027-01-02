package cargopilot.backend.common.error;

/** Refusals that any module can give. */
public enum CommonError implements ErrorCode {
    VALIDATION(400, "validation"),
    MALFORMED(400, "malformed"),
    BAD_REQUEST(400, "badRequest"),
    /** A call that creates something must say which save it is (ADR 0023). */
    IDEMPOTENCY_KEY_MISSING(400, "idempotencyKeyMissing"),
    UNAUTHENTICATED(401, "unauthenticated"),
    FORBIDDEN(403, "forbidden"),
    /** The package of the company does not have the program. */
    NOT_IN_PACKAGE(403, "notInPackage"),
    /** The system administrator turned the program off, for every company. */
    PROGRAM_OFF(403, "programOff"),
    /** The subscription has ended, and its read-only days run. */
    SUBSCRIPTION_READ_ONLY(403, "subscriptionReadOnly"),
    /** The read-only days are over as well. */
    SUBSCRIPTION_ENDED(403, "subscriptionEnded"),
    NOT_FOUND(404, "notFound"),
    METHOD_NOT_ALLOWED(405, "methodNotAllowed"),
    CONFLICT(409, "conflict"),
    STALE_VERSION(409, "staleVersion"),
    /** The screen was drawn with other choices of the company than those that count now (ADR 0040). */
    SETTINGS_CHANGED(409, "settingsChanged"),
    /** The save did not say by which choices its screen was drawn, or not by all of them (ADR 0040). */
    SETTINGS_MISSING(409, "settingsMissing"),
    /** The same save was done already, with other content (ADR 0023). */
    SAVED_BEFORE(409, "savedBefore"),
    /** A rule of the system administrator warns. The fields say which, and the caller can accept them. */
    WARNINGS_TO_ACCEPT(409, "warningsToAccept"),
    /** Of a company, or of the system: somebody must be left who can let the others in. */
    LAST_ADMINISTRATOR(409, "lastAdministrator"),
    /** An area or group of the menu cannot be deleted while something is in it. */
    MENU_NOT_EMPTY(409, "menuNotEmpty"),
    /** Without this program a company could not manage itself, so it is neither hidden nor turned off. */
    MENU_NEEDED(409, "menuNeeded"),
    TOO_LARGE(413, "tooLarge"),
    UNSUPPORTED_MEDIA_TYPE(415, "unsupportedMediaType"),
    INTERNAL(500, "internal"),
    /** Something we depend on is down or too busy. Trying again later can work. */
    UNAVAILABLE(503, "unavailable");

    private final int status;
    private final String code;

    CommonError(int status, String code) {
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

    /** The reason for a status that Spring or the server chose. */
    public static CommonError ofStatus(int status) {
        for (CommonError error : values()) {
            if (error.status == status && status != 400) {
                return error;
            }
        }
        return status >= 500 ? INTERNAL : BAD_REQUEST;
    }
}
