package dev.cargopilot.common.web;

import dev.cargopilot.common.tenancy.TenantUnavailableException;
import java.sql.SQLException;
import java.util.List;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.dao.OptimisticLockingFailureException;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.validation.BindException;
import org.springframework.web.ErrorResponse;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import org.springframework.http.converter.HttpMessageNotReadableException;

@RestControllerAdvice
public class ApiExceptionHandler {
    private static final Logger log = LoggerFactory.getLogger(ApiExceptionHandler.class);

    @ExceptionHandler(Problem.class)
    ResponseEntity<ApiError> problem(Problem e) {
        return answer(e.body());
    }

    /** Covers @Valid bodies and @Valid query objects: both arrive as a BindException. */
    @ExceptionHandler(BindException.class)
    ResponseEntity<ApiError> invalid(BindException e) {
        var fields = e.getFieldErrors().stream()
                .map(f -> new ApiError.Field(f.getField(), f.getCode() == null ? "invalid" : f.getCode()))
                .toList();
        return answer(ApiError.validation("one or more fields are invalid", fields));
    }

    @ExceptionHandler(HttpMessageNotReadableException.class)
    ResponseEntity<ApiError> unreadable(HttpMessageNotReadableException e) {
        return answer(ApiError.of(400, "malformed", "the body could not be read"));
    }

    /** A path or query value of the wrong type, such as /partners/abc. */
    @ExceptionHandler(MethodArgumentTypeMismatchException.class)
    ResponseEntity<ApiError> mismatch(MethodArgumentTypeMismatchException e) {
        return answer(ApiError.validation(e.getName() + " has the wrong type", List.of(new ApiError.Field(e.getName(), "invalid"))));
    }

    @ExceptionHandler(OptimisticLockingFailureException.class)
    ResponseEntity<ApiError> stale(OptimisticLockingFailureException e) {
        return answer(ApiError.of(409, "staleVersion", "someone else changed the record first"));
    }

    /** The database is the last guard for uniqueness and references; which one failed goes to the log. */
    @ExceptionHandler(DataIntegrityViolationException.class)
    ResponseEntity<ApiError> integrity(DataIntegrityViolationException e) {
        // SQLSTATE class 22: the value itself is impossible, such as a NUL character in a text. Nothing conflicts.
        if (e.getMostSpecificCause() instanceof SQLException sql && String.valueOf(sql.getSQLState()).startsWith("22")) {
            return answer(ApiError.of(400, "malformed", "a value cannot be stored or compared"));
        }
        log.info("Constraint refused a write: {}", e.getMostSpecificCause().getMessage());
        return answer(ApiError.of(409, "conflict", "the change conflicts with existing data"));
    }

    @ExceptionHandler(AccessDeniedException.class)
    ResponseEntity<ApiError> forbidden(AccessDeniedException e) {
        return answer(ApiError.of(403, "forbidden", "the permission is missing"));
    }

    @ExceptionHandler(Exception.class)
    ResponseEntity<ApiError> other(Exception e) {
        if (e instanceof ErrorResponse known) {
            HttpStatusCode status = known.getStatusCode();
            HttpHeaders headers = known.getHeaders();
            String code = status.value() == 404 ? "notFound" : "badRequest";
            return ResponseEntity.status(status).headers(headers)
                    .body(ApiError.of(status.value(), code, known.getBody().getDetail()));
        }
        if (isUnavailable(e)) {
            return answer(ApiError.of(503, "unavailable", "the company's database cannot be reached, try again later"));
        }
        log.error("Unhandled failure", e);
        return answer(ApiError.of(500, "internal", "unexpected failure"));
    }

    /** Transactions and JPA wrap the failure differently, so the whole chain is looked at. */
    private static boolean isUnavailable(Throwable e) {
        for (Throwable cause = e; cause != null; cause = cause.getCause()) {
            if (cause instanceof TenantUnavailableException || cause instanceof SQLException sql && isConnectionLost(sql)) {
                return true;
            }
        }
        return false;
    }

    /** The connection broke while a request was using it. */
    private static boolean isConnectionLost(SQLException e) {
        // SQLSTATE 08: the network broke it. 57P: the server ended it. The rollback after either fails on the pool's
        // closed connection, replaces the first failure, and has no state but only this message.
        return String.valueOf(e.getSQLState()).matches("08.*|57P.*") || "Connection is closed".equals(e.getMessage());
    }

    private static ResponseEntity<ApiError> answer(ApiError error) {
        return ResponseEntity.status(error.status()).body(error);
    }
}
