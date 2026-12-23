package dev.cargopilot.common.web;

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
import org.springframework.http.converter.HttpMessageNotReadableException;

@RestControllerAdvice
public class ApiExceptionHandler {
    private static final Logger log = LoggerFactory.getLogger(ApiExceptionHandler.class);

    @ExceptionHandler(Problem.class)
    ResponseEntity<ApiError> problem(Problem e) {
        return ResponseEntity.status(e.body().status()).body(e.body());
    }

    /** Covers @Valid bodies and @Valid query objects: both arrive as a BindException. */
    @ExceptionHandler(BindException.class)
    ResponseEntity<ApiError> invalid(BindException e) {
        var fields = e.getFieldErrors().stream()
                .map(f -> new ApiError.Field(f.getField(), f.getCode() == null ? "invalid" : f.getCode()))
                .toList();
        return answer(400, "validation", "one or more fields are invalid", fields);
    }

    @ExceptionHandler(HttpMessageNotReadableException.class)
    ResponseEntity<ApiError> unreadable(HttpMessageNotReadableException e) {
        return answer(400, "malformed", "the body could not be read", List.of());
    }

    @ExceptionHandler(OptimisticLockingFailureException.class)
    ResponseEntity<ApiError> stale(OptimisticLockingFailureException e) {
        return answer(409, "staleVersion", "someone else changed the record first", List.of());
    }

    /** The database is the last guard for uniqueness and references; which one failed goes to the log. */
    @ExceptionHandler(DataIntegrityViolationException.class)
    ResponseEntity<ApiError> integrity(DataIntegrityViolationException e) {
        log.info("Constraint refused a write: {}", e.getMostSpecificCause().getMessage());
        return answer(409, "conflict", "the change conflicts with existing data", List.of());
    }

    @ExceptionHandler(AccessDeniedException.class)
    ResponseEntity<ApiError> forbidden(AccessDeniedException e) {
        return answer(403, "forbidden", "the permission is missing", List.of());
    }

    @ExceptionHandler(Exception.class)
    ResponseEntity<ApiError> other(Exception e) {
        if (e instanceof ErrorResponse known) {
            HttpStatusCode status = known.getStatusCode();
            HttpHeaders headers = known.getHeaders();
            String code = status.value() == 404 ? "notFound" : "badRequest";
            return ResponseEntity.status(status).headers(headers)
                    .body(new ApiError(status.value(), code, known.getBody().getDetail(), List.of()));
        }
        log.error("Unhandled failure", e);
        return answer(500, "internal", "unexpected failure", List.of());
    }

    private static ResponseEntity<ApiError> answer(int status, String code, String detail, List<ApiError.Field> fields) {
        return ResponseEntity.status(status).body(new ApiError(status, code, detail, fields));
    }
}
