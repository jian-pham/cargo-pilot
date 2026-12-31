package cargopilot.backend.gateway.adapter.web;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.io.UncheckedIOException;
import org.apache.catalina.connector.ClientAbortException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import org.springframework.web.ErrorResponse;
import org.springframework.web.client.ResourceAccessException;
import org.springframework.web.servlet.HandlerExceptionResolver;
import org.springframework.web.servlet.ModelAndView;

/**
 * Failures after the access check: no route, or the application did not answer. Not an {@code @ExceptionHandler}: when
 * the application breaks off, Spring takes that for a caller who left and drops the exception.
 */
@Component
@Order(Ordered.HIGHEST_PRECEDENCE)
class RouteFailures implements HandlerExceptionResolver {
    private static final Logger log = LoggerFactory.getLogger(RouteFailures.class);

    private final Refusals refusals;

    RouteFailures(Refusals refusals) {
        this.refusals = refusals;
    }

    @Override
    public ModelAndView resolveException(HttpServletRequest req, HttpServletResponse res, Object handler, Exception e) {
        if (e instanceof ClientAbortException) {
            return new ModelAndView(); // nobody is left to answer
        }
        if (res.isCommitted()) {
            // Part of an answer has left. Only a failure makes the server cut the connection; ending normally would
            // tell the caller that the part is the whole.
            throw new IllegalStateException("the answer broke off", e);
        }
        try {
            if (e instanceof ResourceAccessException || e instanceof IOException) {
                refusals.applicationFailed(req, res, e);
            } else if (e instanceof ErrorResponse known) {
                int status = known.getStatusCode().value();
                refusals.write(req, res, status, status == 404 ? "notFound" : "badRequest", "no route takes this request");
            } else {
                log.error("Unhandled failure", e);
                refusals.write(req, res, 500, "internal", "unexpected failure");
            }
        } catch (IOException gone) {
            throw new UncheckedIOException(gone);
        }
        return new ModelAndView();
    }
}
