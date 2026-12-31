package cargopilot.backend.common.tenancy;

/** One company's database cannot be used now. The others are not affected, and this one is tried again later. */
public class TenantUnavailableException extends RuntimeException {
    public TenantUnavailableException(String tenant, Throwable cause) {
        super("the database of " + tenant + " is unavailable", cause);
    }
}
