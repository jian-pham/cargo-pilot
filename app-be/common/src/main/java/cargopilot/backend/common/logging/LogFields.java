package cargopilot.backend.common.logging;

import org.slf4j.MDC;

/** Names of the fields that log lines carry beside the trace and span, which Micrometer sets. */
public final class LogFields {
    public static final String TENANT = "tenant";
    public static final String USER = "user";
    public static final String OFFICE = "office";
    /** The deepest class and method that a failure came from. */
    public static final String FAILED_AT = "failedAt";

    private LogFields() {}

    /** Called once the token is checked: from here on every line of this request names the company, the office and the user. A system administrator has only the last. */
    public static void identify(String tenant, String office, String user) {
        if (tenant != null) {
            MDC.put(TENANT, tenant);
            MDC.put(OFFICE, office);
        }
        MDC.put(USER, user);
    }

    /** At the end of a request, because its thread answers others. */
    public static void forget() {
        MDC.remove(TENANT);
        MDC.remove(OFFICE);
        MDC.remove(USER);
        MDC.remove(FAILED_AT);
    }
}
