package cargopilot.backend.common.repeat;

import java.lang.annotation.Documented;
import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

/**
 * On the method of a controller that creates a record or saves several (ADR 0023). The caller sends {@code Idempotency-Key}, and the same
 * key again gets the first answer: nothing runs a second time.
 */
@Documented
@Target(ElementType.METHOD)
@Retention(RetentionPolicy.RUNTIME)
public @interface Once {}
