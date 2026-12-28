package dev.cargopilot.common.logging.adapter.web;

import dev.cargopilot.common.logging.LogFields;
import dev.cargopilot.common.logging.adapter.persistence.SqlTotals;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.slf4j.MDC;
import org.slf4j.event.Level;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

/**
 * One log line per request, and the trace id in the answer so a user can report it. It runs inside the trace,
 * which Spring opens one step earlier, and outside security, so refused requests are logged too.
 * Bodies, query strings and headers are never logged: they hold passwords, tokens and customer data.
 */
@Component
@Order(Ordered.HIGHEST_PRECEDENCE + 2)
public class RequestLogFilter extends OncePerRequestFilter {
    private static final Logger log = LoggerFactory.getLogger(RequestLogFilter.class);

    /** Called once the token is checked: from here on every line of this request names the company, the office and the user. A system administrator has only the last. */
    public static void identify(String tenant, String office, String user) {
        if (tenant != null) {
            MDC.put(LogFields.TENANT, tenant);
            MDC.put(LogFields.OFFICE, office);
        }
        MDC.put(LogFields.USER, user);
    }

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        return request.getRequestURI().startsWith("/actuator/");
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        long start = System.nanoTime();
        String traceId = MDC.get("traceId");
        if (traceId != null) {
            response.setHeader("X-Trace-Id", traceId);
        }
        try {
            chain.doFilter(request, response);
        } finally {
            print(request, response.getStatus(), (System.nanoTime() - start) / 1_000_000);
            MDC.remove(LogFields.TENANT);
            MDC.remove(LogFields.OFFICE);
            MDC.remove(LogFields.USER);
            MDC.remove(LogFields.FAILED_AT);
        }
    }

    /** The values are also fields of their own, so that a log store can search and count them. */
    private static void print(HttpServletRequest request, int status, long millis) {
        var sql = SqlTotals.of(request);
        String failedAt = status >= 400 && MDC.get(LogFields.FAILED_AT) != null ? " at " + MDC.get(LogFields.FAILED_AT) : "";
        log.atLevel(status >= 500 ? Level.ERROR : Level.INFO)
                .addKeyValue("method", request.getMethod()).addKeyValue("path", request.getRequestURI())
                .addKeyValue("status", status).addKeyValue("durationMs", millis)
                .addKeyValue("sqlCount", sql.statements()).addKeyValue("sqlMs", sql.millis())
                .log("{} {} {} {}ms, {} sql {}ms{}", request.getMethod(), request.getRequestURI(), status, millis, sql.statements(), sql.millis(), failedAt);
    }
}
