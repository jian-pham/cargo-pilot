package dev.cargopilot.common.logging.adapter.persistence;

import jakarta.servlet.http.HttpServletRequest;
import org.springframework.web.context.request.RequestAttributes;
import org.springframework.web.context.request.RequestContextHolder;

/** What one request spent in the database. */
public class SqlTotals {
    private static final String KEY = SqlTotals.class.getName();

    private int statements;
    private long millis;

    /** Work without a request, such as a scheduled job, has no line to print it on. */
    static void add(long millis) {
        var request = RequestContextHolder.getRequestAttributes();
        if (request == null) {
            return;
        }
        var totals = (SqlTotals) request.getAttribute(KEY, RequestAttributes.SCOPE_REQUEST);
        if (totals == null) {
            totals = new SqlTotals();
            request.setAttribute(KEY, totals, RequestAttributes.SCOPE_REQUEST);
        }
        totals.statements++;
        totals.millis += millis;
    }

    public static SqlTotals of(HttpServletRequest request) {
        return request.getAttribute(KEY) instanceof SqlTotals totals ? totals : new SqlTotals();
    }

    public int statements() {
        return statements;
    }

    public long millis() {
        return millis;
    }
}
