package dev.cargopilot.common.error.adapter.web;

import dev.cargopilot.common.error.ApiError;
import dev.cargopilot.common.error.ApiErrors;
import dev.cargopilot.common.error.CommonError;
import dev.cargopilot.common.error.FieldError;
import dev.cargopilot.common.error.Problem;
import dev.cargopilot.common.tenancy.TenantUnavailableException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.ConstraintViolationException;
import java.sql.SQLException;
import java.util.Arrays;
import java.util.List;
import java.util.stream.StreamSupport;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.MessageSourceResolvable;
import org.springframework.core.NestedExceptionUtils;
import org.springframework.dao.ConcurrencyFailureException;
import org.springframework.dao.DataAccessResourceFailureException;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.dao.OptimisticLockingFailureException;
import org.springframework.dao.QueryTimeoutException;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.AuthenticationException;
import org.springframework.transaction.CannotCreateTransactionException;
import org.springframework.transaction.TransactionTimedOutException;
import org.springframework.validation.BindException;
import org.springframework.web.ErrorResponse;
import org.springframework.web.bind.MissingRequestValueException;
import org.springframework.web.bind.MissingServletRequestParameterException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.context.request.async.AsyncRequestNotUsableException;
import org.springframework.web.method.annotation.HandlerMethodValidationException;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;

/**
 * Turns every exception of a controller into a refusal body. What fails outside the controllers is answered by
 * SecurityConfig and ErrorPageController. Nothing about the inside of the system goes to the caller.
 */
@RestControllerAdvice
public class ApiExceptionHandler {
    private static final Logger log = LoggerFactory.getLogger(ApiExceptionHandler.class);

    private final ApiErrors errors;

    public ApiExceptionHandler(ApiErrors errors) {
        this.errors = errors;
    }

    @ExceptionHandler(Problem.class)
    ResponseEntity<ApiError> problem(Problem e, HttpServletRequest request) {
        return ResponseEntity.status(e.error().status())
                .body(errors.of(request, e.error().status(), e.error(), e.getMessage(), e.fields(), e.values()));
    }

    // ---- The request is wrong ----

    /** Covers @Valid bodies and @Valid query objects: both arrive as a BindException. */
    @ExceptionHandler(BindException.class)
    ResponseEntity<ApiError> invalid(BindException e, HttpServletRequest request) {
        return invalid(request, e.getFieldErrors().stream()
                .map(field -> field.isBindingFailure() ? FieldError.of(field.getField(), FieldError.INVALID) : fieldError(field.getField(), field))
                .toList());
    }

    /** Constraints written on the parameters of a controller method. */
    @ExceptionHandler(HandlerMethodValidationException.class)
    ResponseEntity<ApiError> invalid(HandlerMethodValidationException e, HttpServletRequest request) {
        return invalid(request, e.getParameterValidationResults().stream()
                .flatMap(parameter -> parameter.getResolvableErrors().stream()
                        .map(error -> fieldError(String.valueOf(parameter.getMethodParameter().getParameterName()), error)))
                .toList());
    }

    /** Constraints checked below the controllers, such as on an entity when it is saved. */
    @ExceptionHandler(ConstraintViolationException.class)
    ResponseEntity<ApiError> invalid(ConstraintViolationException e, HttpServletRequest request) {
        return invalid(request, e.getConstraintViolations().stream().map(violation -> {
            String field = StreamSupport.stream(violation.getPropertyPath().spliterator(), false).reduce((first, last) -> last).map(Object::toString).orElse("");
            return FieldError.of(field, FieldError.INVALID);
        }).toList());
    }

    /** A path or query value of the wrong type, such as /partners/abc. */
    @ExceptionHandler(MethodArgumentTypeMismatchException.class)
    ResponseEntity<ApiError> mismatch(MethodArgumentTypeMismatchException e, HttpServletRequest request) {
        return invalid(request, List.of(FieldError.of(e.getName(), FieldError.INVALID)));
    }

    @ExceptionHandler(MissingRequestValueException.class)
    ResponseEntity<ApiError> missing(MissingRequestValueException e, HttpServletRequest request) {
        return e instanceof MissingServletRequestParameterException parameter
                ? invalid(request, List.of(FieldError.of(parameter.getParameterName(), FieldError.MISSING)))
                : answer(request, CommonError.BAD_REQUEST, e.getBody().getDetail());
    }

    @ExceptionHandler(HttpMessageNotReadableException.class)
    ResponseEntity<ApiError> unreadable(HttpServletRequest request) {
        return answer(request, CommonError.MALFORMED, "the body could not be read");
    }

    // ---- The caller may not ----

    @ExceptionHandler(AuthenticationException.class)
    ResponseEntity<ApiError> unauthenticated(HttpServletRequest request) {
        return answer(request, CommonError.UNAUTHENTICATED, "a valid access token is required");
    }

    @ExceptionHandler(AccessDeniedException.class)
    ResponseEntity<ApiError> forbidden(HttpServletRequest request) {
        return answer(request, CommonError.FORBIDDEN, "the permission is missing");
    }

    // ---- The database refuses ----

    @ExceptionHandler(OptimisticLockingFailureException.class)
    ResponseEntity<ApiError> stale(HttpServletRequest request) {
        return answer(request, CommonError.STALE_VERSION, "someone else changed the record first");
    }

    /** The database is the last guard for uniqueness and references; which one failed goes to the log. */
    @ExceptionHandler(DataIntegrityViolationException.class)
    ResponseEntity<ApiError> integrity(DataIntegrityViolationException e, HttpServletRequest request) {
        // SQLSTATE class 22: the value itself is impossible, such as a NUL character in a text. Nothing conflicts.
        if (e.getMostSpecificCause() instanceof SQLException sql && String.valueOf(sql.getSQLState()).startsWith("22")) {
            return answer(request, CommonError.MALFORMED, "a value cannot be stored or compared");
        }
        log.info("Constraint refused a write: {}", e.getMostSpecificCause().getMessage());
        return answer(request, CommonError.CONFLICT, "the change conflicts with existing data");
    }

    /** Down, no connection free, a deadlock, or a wait that took too long. The caller did nothing wrong and may try again. */
    @ExceptionHandler({TenantUnavailableException.class, DataAccessResourceFailureException.class, CannotCreateTransactionException.class, TransactionTimedOutException.class,
        QueryTimeoutException.class, ConcurrencyFailureException.class})
    ResponseEntity<ApiError> unavailable(Exception e, HttpServletRequest request) {
        if (NestedExceptionUtils.getMostSpecificCause(e) instanceof TenantUnavailableException closed) {
            // Its pool said why when it noticed. A stack trace for each refused request would only bury that line.
            log.warn("A request was refused: {}", closed.getMessage());
        } else {
            log.error("The database did not serve a request", e);
        }
        return answer(request, CommonError.UNAVAILABLE, "the database is not available");
    }

    // ---- Everything else ----

    /** The caller has hung up, so there is nobody to answer. */
    @ExceptionHandler(AsyncRequestNotUsableException.class)
    void gone(AsyncRequestNotUsableException e) {
        log.debug("The caller hung up: {}", e.getMessage());
    }

    /** Spring's own refusals carry their status: unknown path, wrong method, wrong content type, too large. */
    @ExceptionHandler(Exception.class)
    ResponseEntity<ApiError> other(Exception e, HttpServletRequest request) {
        if (e instanceof ErrorResponse known && known.getStatusCode().value() < 500) {
            int status = known.getStatusCode().value();
            return ResponseEntity.status(status).headers(known.getHeaders())
                    .body(errors.of(request, status, CommonError.ofStatus(status), known.getBody().getDetail(), List.of()));
        }
        if (isConnectionLost(e)) {
            return unavailable(e, request);
        }
        log.error("Unhandled failure", e);
        return answer(request, CommonError.INTERNAL, "unexpected failure");
    }

    /**
     * The connection broke while the request was using it. The rollback then fails as well, on the pool's closed
     * connection, and replaces the first failure with one that has no SQLSTATE, only this message. Without a transaction there is
     * also no wrapper of Spring around a connection that nobody could get.
     */
    private static boolean isConnectionLost(Throwable failure) {
        for (Throwable cause = failure; cause != null; cause = cause.getCause()) {
            if (cause instanceof TenantUnavailableException) {
                return true;
            }
            // SQLSTATE 08: the network broke it. 57P: the server ended it.
            if (cause instanceof SQLException sql
                    && (String.valueOf(sql.getSQLState()).matches("08.*|57P.*") || "Connection is closed".equals(sql.getMessage()))) {
                return true;
            }
        }
        return false;
    }

    /** Spring puts the name of the field first and the values of the constraint after it, in the order of their names. */
    private static FieldError fieldError(String name, MessageSourceResolvable error) {
        String[] codes = error.getCodes();
        Object[] arguments = error.getArguments();
        return FieldError.of(name, codes == null || codes.length == 0 ? FieldError.INVALID : codes[codes.length - 1],
                arguments == null || arguments.length < 2 ? new Object[0] : Arrays.copyOfRange(arguments, 1, arguments.length));
    }

    private ResponseEntity<ApiError> invalid(HttpServletRequest request, List<FieldError> fields) {
        return ResponseEntity.badRequest()
                .body(errors.of(request, CommonError.VALIDATION.status(), CommonError.VALIDATION, "one or more fields are invalid", fields));
    }

    private ResponseEntity<ApiError> answer(HttpServletRequest request, CommonError error, String detail) {
        return ResponseEntity.status(error.status()).body(errors.of(request, error, detail));
    }
}
