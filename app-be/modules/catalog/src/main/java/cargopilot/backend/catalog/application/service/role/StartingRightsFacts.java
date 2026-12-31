package cargopilot.backend.catalog.application.service.role;

import cargopilot.backend.catalog.domain.model.StartingRole;
import java.util.stream.Collectors;

/** What a starting role may do, for the audit log. */
record StartingRightsFacts(String code, String controls) {
    static StartingRightsFacts of(StartingRole role) {
        return new StartingRightsFacts(role.getCode(), role.getControlCodes().stream().sorted().collect(Collectors.joining(", ")));
    }
}
