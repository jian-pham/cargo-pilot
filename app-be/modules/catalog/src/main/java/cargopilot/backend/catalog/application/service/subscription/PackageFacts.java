package cargopilot.backend.catalog.application.service.subscription;

import cargopilot.backend.catalog.domain.model.Program;
import cargopilot.backend.catalog.domain.model.SubscriptionPackage;
import java.util.stream.Collectors;

/** A package as the audit log has it. */
record PackageFacts(String code, String name, int maxUsers, String programs) {
    static PackageFacts of(SubscriptionPackage p) {
        return new PackageFacts(p.getCode(), p.getName(), p.getMaxUsers(),
                p.getPrograms().stream().map(Program::getCode).sorted().collect(Collectors.joining(", ")));
    }
}
