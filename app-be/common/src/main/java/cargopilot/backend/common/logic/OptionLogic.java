package cargopilot.backend.common.logic;

import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;
import org.springframework.stereotype.Component;

/**
 * Marks the class that holds the logic of an option, and makes it a component (ADR 0039). It is the only class that knows the choices about its decision. It takes
 * facts and gives an answer, so that a step of a save, a button, an import and a print can all ask it. A step names the option through it,
 * {@code creditLimit.option()}, so that the constant stays with one class.
 *
 * <p>Calls go one way: service of a record, RecordGate and its steps, this class, data. LogicDirectionTest follows what a marked class uses, also through its helpers, and fails when
 * that reaches {@code RecordGate}, anything else of {@code common.saving}, a service of its module, or another marked class. It also fails when a class that reads an option is
 * neither marked nor an {@code OptStep}. Data of another module comes through an interface of an {@code api} package.
 */
@Target(ElementType.TYPE)
@Retention(RetentionPolicy.RUNTIME)
@Component
public @interface OptionLogic {}
