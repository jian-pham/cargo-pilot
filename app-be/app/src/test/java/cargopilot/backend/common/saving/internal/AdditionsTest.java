package cargopilot.backend.common.saving.internal;

import static org.assertj.core.api.Assertions.assertThat;

import cargopilot.backend.common.saving.step.RecordAction;
import cargopilot.backend.common.saving.table.TableSteps;
import java.lang.reflect.Modifier;
import java.util.Arrays;
import java.util.List;
import org.junit.jupiter.api.Test;

class AdditionsTest {
    /** Else a method with a default, such as the one that locks a record, would be skipped without a word when a caller adds logic. */
    @Test
    void everyMethodIsPassedOnToTheStepsOfTheRecord() {
        assertThat(notPassedOn(TableSteps.class, AddedTableSteps.class)).isEmpty();
        assertThat(notPassedOn(RecordAction.class, AddedAction.class)).isEmpty();
        assertThat(notPassedOn(TableSteps.class, TableSteps.class)).contains("find", "remember", "findAll", "keeps");
    }

    private static List<String> notPassedOn(Class<?> declared, Class<?> passing) {
        return Arrays.stream(declared.getMethods()).filter(method -> !Modifier.isStatic(method.getModifiers())).filter(method -> {
            try {
                return passing.getMethod(method.getName(), method.getParameterTypes()).getDeclaringClass().isInterface();
            } catch (NoSuchMethodException e) {
                return true;
            }
        }).map(method -> method.getName()).toList();
    }
}
