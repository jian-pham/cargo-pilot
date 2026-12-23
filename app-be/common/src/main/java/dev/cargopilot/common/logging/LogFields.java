package dev.cargopilot.common.logging;

/** Names of the fields that log lines carry beside the trace and span, which Micrometer sets. */
public final class LogFields {
    public static final String TENANT = "tenant";
    public static final String USER = "user";
    public static final String OFFICE = "office";
    /** The deepest class and method that a failure came from. */
    public static final String FAILED_AT = "failedAt";

    private LogFields() {}
}
