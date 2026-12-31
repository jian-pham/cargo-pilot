package cargopilot.backend.common.tenancy;

import java.util.function.Supplier;

/** The company the current thread works for. Set it before a transaction opens: that is when the database is picked. */
public final class TenantContext {
    private static final ThreadLocal<String> CURRENT = new ThreadLocal<>();

    private TenantContext() {}

    public static String current() {
        return CURRENT.get();
    }

    public static <T> T call(String tenant, Supplier<T> work) {
        String before = CURRENT.get();
        CURRENT.set(tenant);
        try {
            return work.get();
        } finally {
            if (before == null) {
                CURRENT.remove();
            } else {
                CURRENT.set(before);
            }
        }
    }
}
