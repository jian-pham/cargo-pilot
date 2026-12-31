package cargopilot.backend.common.history;

import java.lang.annotation.ElementType;
import java.lang.annotation.Inherited;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

/**
 * Leaves a field, or everything of an entity, out of the history of changes: secrets, and columns that only the machine
 * reads. Everything without it is recorded, so a new secret needs it from its first day.
 */
@Inherited
@Target({ElementType.FIELD, ElementType.TYPE})
@Retention(RetentionPolicy.RUNTIME)
public @interface NotInHistory {}
