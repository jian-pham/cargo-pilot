package cargopilot.backend.gateway.adapter.web;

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

/** One line a request. Never the query, a header or a body: they carry personal data and tokens. */
@Component
@Order(Ordered.HIGHEST_PRECEDENCE + 10) // inside Spring's observation filter, so that the line has the trace id
class RequestLogFilter extends OncePerRequestFilter {
    private static final Logger log = LoggerFactory.getLogger(RequestLogFilter.class);

    /** The names the application uses for the same fields. */
    static final String TENANT = "tenant";
    static final String USER = "user";

    @Override
    protected void doFilterInternal(HttpServletRequest req, HttpServletResponse res, FilterChain chain)
            throws ServletException, IOException {
        long start = System.nanoTime();
        try {
            chain.doFilter(req, res);
        } finally {
            long millis = (System.nanoTime() - start) / 1_000_000;
            log.atLevel(res.getStatus() >= 500 ? Level.ERROR : Level.INFO)
                    .addKeyValue("method", req.getMethod()).addKeyValue("path", req.getRequestURI())
                    .addKeyValue("status", res.getStatus()).addKeyValue("durationMs", millis)
                    .log("{} {} {} {}ms", req.getMethod(), req.getRequestURI(), res.getStatus(), millis);
            MDC.remove(TENANT);
            MDC.remove(USER);
        }
    }
}
