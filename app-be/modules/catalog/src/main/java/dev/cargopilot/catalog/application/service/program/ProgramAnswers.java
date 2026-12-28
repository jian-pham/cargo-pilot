package dev.cargopilot.catalog.application.service.program;

import dev.cargopilot.catalog.application.dto.program.SystemProgramResponse;
import dev.cargopilot.catalog.application.dto.subscription.PackageUses;
import dev.cargopilot.catalog.application.mapper.ProgramMapper;
import dev.cargopilot.catalog.application.port.out.SoldControlStore;
import dev.cargopilot.catalog.application.port.out.SoldProgramStore;
import dev.cargopilot.catalog.application.service.role.AllowedControls;
import dev.cargopilot.catalog.domain.model.Program;
import dev.cargopilot.catalog.domain.model.ProgramControl;
import java.util.List;
import java.util.stream.Collectors;
import org.springframework.stereotype.Component;

/** Programs as they are answered, with their buttons and how many packages have them. */
@Component
class ProgramAnswers {
    private final SoldProgramStore programs;
    private final SoldControlStore controls;
    private final AllowedControls allowed;
    private final ProgramMapper mapper;

    ProgramAnswers(SoldProgramStore programs, SoldControlStore controls, AllowedControls allowed, ProgramMapper mapper) {
        this.programs = programs;
        this.controls = controls;
        this.allowed = allowed;
        this.mapper = mapper;
    }

    SystemProgramResponse of(Program program) {
        return of(List.of(program)).getFirst();
    }

    /** In their order. */
    List<SystemProgramResponse> of(List<Program> some) {
        var buttons = controls.findAllByOrderBySortOrderAscIdAsc().stream().collect(Collectors.groupingBy(ProgramControl::getProgramCode));
        var uses = programs.countPackages().stream().collect(Collectors.toMap(PackageUses::program, PackageUses::packages));
        return some.stream().map(program -> {
            var its = buttons.getOrDefault(program.getCode(), List.of());
            return mapper.toResponse(program, uses.getOrDefault(program.getCode(), 0L), its, allowed.of(program, its));
        }).toList();
    }
}
