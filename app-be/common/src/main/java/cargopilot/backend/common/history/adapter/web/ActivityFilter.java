package cargopilot.backend.common.history.adapter.web;

import cargopilot.backend.common.error.ApiErrors;
import cargopilot.backend.common.error.CommonError;
import cargopilot.backend.common.history.ActivityAction;
import cargopilot.backend.common.history.ActivityLog;
import cargopilot.backend.common.history.CurrentCall;
import cargopilot.backend.common.security.CalledApis;
import cargopilot.backend.common.tenancy.TenantContext;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.time.Instant;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

/**
 * Records what a user did: each call that writes, and each that an access rule gives an action. Outside security, so that
 * refused calls are there too, and after the transaction of the work, because that of a refused call was rolled back.
 */
@Component
@Order(Ordered.HIGHEST_PRECEDENCE + 3) // inside the trace and RequestLogFilter
class ActivityFilter extends OncePerRequestFilter {
    private static final Logger log = LoggerFactory.getLogger(ActivityFilter.class);
    /** The gateway writes it over whatever a caller sent. A caller who reaches the application without the gateway could invent it. */
    private static final String CLIENT_ADDRESS = "X-Client-Address";

    private final CalledApis apis;
    private final ActivityLog activities;

    ActivityFilter(CalledApis apis, ActivityLog activities) {
        this.apis = apis;
        this.activities = activities;
    }

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        return request.getRequestURI().startsWith("/actuator/");
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        var start = Instant.now();
        long ticks = System.nanoTime();
        var call = CurrentCall.open(request.getMethod(), apis.find(request).orElse(null));
        // Until the chain has ended by itself. What it throws becomes this answer, further out.
        int status = CommonError.INTERNAL.status();
        String error = CommonError.INTERNAL.code();
        try {
            chain.doFilter(request, response);
            status = response.getStatus();
            error = status >= 400 ? ApiErrors.codeOf(request) : null;
        } finally {
            try {
                if (call.isRecorded()) {
                    record(call, start, new ActivityLog.Result(status, error, (System.nanoTime() - ticks) / 1_000_000, clientAddress(call, request)));
                }
            } finally {
                CurrentCall.close();
            }
        }
    }

    /** The work is done and answered, so a failure here is ours alone. */
    private void record(CurrentCall call, Instant start, ActivityLog.Result result) {
        try {
            TenantContext.call(call.tenant(), () -> {
                activities.add(call, start, result);
                return null;
            });
        } catch (RuntimeException e) {
            log.error("An action is missing in the history of {}: {} {} {}", call.tenant(), call.method(), call.path(), result.status(), e);
        }
    }

    /** For sign-ins only, as the owner decided. */
    private static String clientAddress(CurrentCall call, HttpServletRequest request) {
        if (call.action() != ActivityAction.SIGN_IN) {
            return null;
        }
        String passedOn = request.getHeader(CLIENT_ADDRESS);
        return passedOn != null && passedOn.matches("[0-9a-fA-F:.]{2,45}") ? passedOn : request.getRemoteAddr();
    }
}
