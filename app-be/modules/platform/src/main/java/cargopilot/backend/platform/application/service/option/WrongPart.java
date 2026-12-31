package cargopilot.backend.platform.application.service.option;

import cargopilot.backend.common.error.FieldError;
import cargopilot.backend.common.error.Problem;
import java.util.List;

/**
 * Something in the value of an option that does not count.
 *
 * @param field where it is refused, such as value[1].width
 * @param part of the value, such as the column fax. Null for all of it
 */
record WrongPart(String field, String part, String code) {
    static void refuse(List<WrongPart> wrong) {
        if (!wrong.isEmpty()) {
            throw Problem.fields(wrong.stream().map(one -> FieldError.of(one.field(), one.code())).toList());
        }
    }
}
