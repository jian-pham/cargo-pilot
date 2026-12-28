package dev.cargopilot.common.logging;

import dev.cargopilot.common.error.Problem;
import dev.cargopilot.common.logging.adapter.web.RequestLogFilter;
import dev.cargopilot.common.logging.config.LoggingProperties;
import io.micrometer.observation.Observation;
import io.micrometer.observation.ObservationRegistry;
import org.aspectj.lang.ProceedingJoinPoint;
import org.aspectj.lang.annotation.Around;
import org.aspectj.lang.annotation.Aspect;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.slf4j.MDC;
import org.springframework.aop.framework.AopProxyUtils;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import org.springframework.web.context.request.RequestContextHolder;

/**
 * Follows a request from the controller through the service to the repository: each step is a span of the trace, with
 * its duration, and the deepest step that failed is remembered. Arguments and results are never logged.
 * It goes around the transaction, so a failing or slow commit belongs to the service.
 */
@Aspect
@Component
@Order(Ordered.HIGHEST_PRECEDENCE + 100)
class FlowLog {
    private static final Logger log = LoggerFactory.getLogger("cargopilot.flow");

    private final ObservationRegistry observations;
    private final LoggingProperties properties;

    FlowLog(ObservationRegistry observations, LoggingProperties properties) {
        this.observations = observations;
        this.properties = properties;
    }

    @Around("execution(* dev.cargopilot.*.adapter.in.web..*.*(..))")
    Object controller(ProceedingJoinPoint call) throws Throwable {
        return follow("controller", call.getTarget().getClass(), call);
    }

    @Around("execution(* dev.cargopilot.*.application.service..*.*(..))")
    Object service(ProceedingJoinPoint call) throws Throwable {
        return follow("service", call.getTarget().getClass(), call);
    }

    /** By type and not by name of the bean: the factory that makes a repository has the same name, and must stay as it is. */
    @Around("execution(* org.springframework.data.repository.Repository+.*(..))")
    Object repository(ProceedingJoinPoint call) throws Throwable {
        return follow("repository", AopProxyUtils.proxiedUserInterfaces(call.getThis())[0], call);
    }

    private Object follow(String layer, Class<?> type, ProceedingJoinPoint call) throws Throwable {
        String step = type.getSimpleName() + "." + call.getSignature().getName();
        var span = Observation.start("cargopilot.step", observations).contextualName(step)
                .lowCardinalityKeyValue("layer", layer).lowCardinalityKeyValue("step", step);
        long start = System.nanoTime();
        Throwable failure = null;
        try (var scope = span.openScope()) {
            try {
                return call.proceed();
            } catch (Throwable e) {
                failure = e;
                span.error(e);
                throw e;
            } finally {
                report(layer, step, (System.nanoTime() - start) / 1_000_000, failure);
            }
        } finally {
            span.stop();
        }
    }

    private void report(String layer, String step, long millis, Throwable failure) {
        // The innermost step reports first. RequestLogFilter clears the field, so only a request may set it.
        if (failure != null && MDC.get(LogFields.FAILED_AT) == null && RequestContextHolder.getRequestAttributes() != null) {
            MDC.put(LogFields.FAILED_AT, step);
        }
        String end = failure == null ? "ok" : failure instanceof Problem ? "refused" : "failed: " + failure.getClass().getSimpleName();
        if (millis >= properties.slowStep().toMillis()) {
            log.warn("slow {} {} {}ms {}", layer, step, millis, end);
        } else {
            log.debug("{} {} {}ms {}", layer, step, millis, end);
        }
    }
}
