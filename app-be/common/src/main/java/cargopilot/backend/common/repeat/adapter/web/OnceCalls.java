package cargopilot.backend.common.repeat.adapter.web;

import cargopilot.backend.common.error.CommonError;
import cargopilot.backend.common.error.Problem;
import cargopilot.backend.common.repeat.CallKey;
import cargopilot.backend.common.repeat.Once;
import cargopilot.backend.common.repeat.port.AnsweredCalls;
import java.lang.reflect.Method;
import org.aspectj.lang.ProceedingJoinPoint;
import org.aspectj.lang.annotation.Around;
import org.aspectj.lang.annotation.Aspect;
import org.aspectj.lang.reflect.MethodSignature;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.AnnotatedElementUtils;
import org.springframework.core.annotation.Order;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Component;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;
import tools.jackson.databind.json.JsonMapper;

/**
 * Lets a call with {@link Once} run one time only (ADR 0023). Its transaction is around that of the service, which joins it: the key is
 * saved with the record, or neither is. Outside FlowLog, because a repeated call has no steps.
 */
@Aspect
@Component
@Order(Ordered.HIGHEST_PRECEDENCE + 50)
class OnceCalls {
    private static final String HEADER = "Idempotency-Key";
    /** cargopilot.backend.{module}.adapter.in.web */
    private static final int MODULE = 2;

    private final AnsweredCalls answered;
    private final JsonMapper json;

    OnceCalls(AnsweredCalls answered, JsonMapper json) {
        this.answered = answered;
        this.json = json;
    }

    @Around("@annotation(cargopilot.backend.common.repeat.Once)")
    Object once(ProceedingJoinPoint call) {
        var request = ((ServletRequestAttributes) RequestContextHolder.currentRequestAttributes()).getRequest();
        var key = CallKey.of(request.getHeader(HEADER), request.getRemoteUser(), request.getMethod() + " " + request.getRequestURI());
        if (key == null) {
            throw Problem.of(CommonError.IDEMPOTENCY_KEY_MISSING, "this call needs the header " + HEADER + " with a UUID");
        }
        Method method = ((MethodSignature) call.getSignature()).getMethod();
        var calls = answered.of(method.getDeclaringClass().getPackageName().split("\\.")[MODULE]);
        byte[] body = SentBody.ofThisCall();
        return calls.inTransaction(() -> {
            if (!calls.begin(key, body)) {
                var first = calls.find(key);
                if (!key.isSame(first.request(), body)) {
                    throw Problem.of(CommonError.SAVED_BEFORE, "the key was used before, with another request");
                }
                throw new AnsweredBefore(first.status(), key.open(first.answer()));
            }
            Object answer = proceed(call);
            calls.finish(key, statusOf(method), json.writeValueAsBytes(answer));
            return answer;
        });
    }

    private static Object proceed(ProceedingJoinPoint call) {
        try {
            return call.proceed();
        } catch (RuntimeException | Error e) {
            throw e;
        } catch (Throwable e) {
            throw new IllegalStateException(e);
        }
    }

    private static int statusOf(Method method) {
        var status = AnnotatedElementUtils.findMergedAnnotation(method, ResponseStatus.class);
        return (status == null ? HttpStatus.OK : status.code()).value();
    }

    /** Before ApiExceptionHandler, which takes every exception. */
    @RestControllerAdvice
    @Order(Ordered.HIGHEST_PRECEDENCE)
    static class Answers {
        @ExceptionHandler(AnsweredBefore.class)
        ResponseEntity<byte[]> again(AnsweredBefore first) {
            return ResponseEntity.status(first.status()).contentType(MediaType.APPLICATION_JSON).body(first.answer());
        }
    }
}
