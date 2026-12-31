package cargopilot.backend.common.history;

/** What a user did. An access rule may name one; a call that writes and names none is a SAVE. Each is also in the check of the table. */
public enum ActivityAction {
    SIGN_IN,
    SIGN_OUT,
    /** Somebody else's sessions. */
    END_SESSIONS,
    /** A link that lets its holder choose a password. */
    MAKE_LINK,
    CHOOSE_PASSWORD,
    SAVE,
    CONFIRM,
    PRINT,
    EXPORT,
    /** Many values at once, back to what a file or a backup holds. */
    RESTORE,
    /** Only in an access rule: a call that no user decides on, such as renewing a session. */
    NOT_RECORDED
}
