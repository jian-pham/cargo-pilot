package cargopilot.backend.catalog.application.service.program.util;

import cargopilot.backend.catalog.application.service.audit.AuditTexts;
import cargopilot.backend.catalog.domain.model.Program;
import cargopilot.backend.catalog.domain.model.ProgramControl;
import cargopilot.backend.platform.api.ButtonSettings;
import java.util.List;
import java.util.stream.Collectors;
import java.util.stream.Stream;

/** A program with its buttons as the audit log has it. */
public record ProgramFacts(String code, String alias, String name, boolean active, String url, String controls, String buttons) {
    public static ProgramFacts of(Program program, List<ProgramControl> controls) {
        return new ProgramFacts(program.getCode(), program.getAlias(), program.getName(), program.isActive(), program.getUrl(),
                controls.stream().map(ProgramFacts::text).collect(Collectors.joining(", ")), text(program.getButtons()));
    }

    /** Only what was set, such as ButtonValues[id=print, icon=printer]. */
    private static String text(ButtonSettings set) {
        return Stream.concat(set.groups().stream(), set.buttons().stream()).map(AuditTexts::withoutEmpty).collect(Collectors.joining("; "));
    }

    private static String text(ProgramControl control) {
        String names = AuditTexts.names(control.getNames());
        return control.getCode() + " (" + control.getName() + (names.isEmpty() ? "" : "; " + names) + ")";
    }
}
