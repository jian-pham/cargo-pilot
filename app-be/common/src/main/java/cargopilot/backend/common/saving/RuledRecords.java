package cargopilot.backend.common.saving;

import cargopilot.backend.common.rules.RecordFields;
import cargopilot.backend.common.saving.step.SaveSteps;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import org.springframework.stereotype.Component;

/** Every record that takes rules, by the code of its program. */
@Component
public class RuledRecords {
    private final Map<String, RecordFields<?>> byProgram = new HashMap<>();

    RuledRecords(List<SaveSteps<?, ?, ?>> all) {
        all.stream().map(SaveSteps::fields).filter(fields -> fields.program() != null).forEach(fields -> {
            if (byProgram.put(fields.program(), fields) != null) {
                throw new IllegalStateException("two records take the rules of " + fields.program());
            }
        });
    }

    public Optional<RecordFields<?>> of(String program) {
        return Optional.ofNullable(byProgram.get(program));
    }
}
