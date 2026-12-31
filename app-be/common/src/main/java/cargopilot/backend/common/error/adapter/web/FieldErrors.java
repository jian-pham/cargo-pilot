package cargopilot.backend.common.error.adapter.web;

import cargopilot.backend.common.error.FieldError;
import jakarta.validation.ConstraintViolationException;
import java.util.Arrays;
import java.util.List;
import java.util.stream.StreamSupport;
import org.springframework.context.MessageSourceResolvable;
import org.springframework.validation.BindException;
import org.springframework.web.method.annotation.HandlerMethodValidationException;

/** Which fields are wrong, out of each exception that a validation ends with. */
final class FieldErrors {
    private FieldErrors() {}

    static List<FieldError> of(BindException e) {
        return e.getFieldErrors().stream()
                .map(field -> field.isBindingFailure() ? FieldError.of(field.getField(), FieldError.INVALID) : of(field.getField(), field))
                .toList();
    }

    static List<FieldError> of(HandlerMethodValidationException e) {
        return e.getParameterValidationResults().stream()
                .flatMap(parameter -> parameter.getResolvableErrors().stream()
                        .map(error -> of(String.valueOf(parameter.getMethodParameter().getParameterName()), error)))
                .toList();
    }

    static List<FieldError> of(ConstraintViolationException e) {
        return e.getConstraintViolations().stream().map(violation -> {
            String field = StreamSupport.stream(violation.getPropertyPath().spliterator(), false).reduce((first, last) -> last).map(Object::toString).orElse("");
            return FieldError.of(field, FieldError.INVALID);
        }).toList();
    }

    /** Spring puts the name of the field first and the values of the constraint after it, in the order of their names. */
    private static FieldError of(String name, MessageSourceResolvable error) {
        String[] codes = error.getCodes();
        Object[] arguments = error.getArguments();
        return FieldError.of(name, codes == null || codes.length == 0 ? FieldError.INVALID : codes[codes.length - 1],
                arguments == null || arguments.length < 2 ? new Object[0] : Arrays.copyOfRange(arguments, 1, arguments.length));
    }
}
