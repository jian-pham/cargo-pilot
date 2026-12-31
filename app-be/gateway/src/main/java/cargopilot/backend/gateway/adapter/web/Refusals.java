package cargopilot.backend.gateway.adapter.web;

import io.micrometer.tracing.Tracer;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.net.SocketTimeoutException;
import java.net.http.HttpTimeoutException;
import java.util.List;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.core.NestedExceptionUtils;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import tools.jackson.databind.json.JsonMapper;

/** Writes the gateway's own refusals, in the shape the application uses. */
@Component
class Refusals {
    private static final Logger log = LoggerFactory.getLogger(Refusals.class);

    private record Body(int status, String code, String message, String detail, List<Object> fields) {}

    private final JsonMapper json;
    private final Tracer tracer;
    private final RefusalTexts texts;

    Refusals(JsonMapper json, Tracer tracer, RefusalTexts texts) {
        this.texts = texts;
        this.json = json;
        this.tracer = tracer;
    }

    void write(HttpServletRequest req, HttpServletResponse res, int status, String code, String detail) throws IOException {
        res.reset();
        res.setStatus(status);
        res.setContentType(MediaType.APPLICATION_JSON_VALUE);
        // Only here: on every other answer the header comes from the application.
        var span = tracer.currentSpan();
        if (span != null) {
            res.setHeader("X-Trace-Id", span.context().traceId());
        }
        res.getOutputStream().write(json.writeValueAsBytes(new Body(status, code, texts.of(req, code), detail, List.of())));
    }

    void applicationFailed(HttpServletRequest req, HttpServletResponse res, Exception e) throws IOException {
        log.warn("The application did not answer: {}", NestedExceptionUtils.getMostSpecificCause(e).toString());
        boolean slow = false;
        for (Throwable cause = e; cause != null; cause = cause.getCause()) {
            slow |= cause instanceof HttpTimeoutException || cause instanceof SocketTimeoutException;
        }
        write(req, res, slow ? 504 : 502, "unavailable", slow ? "the application is too slow" : "the application cannot be reached");
    }
}
