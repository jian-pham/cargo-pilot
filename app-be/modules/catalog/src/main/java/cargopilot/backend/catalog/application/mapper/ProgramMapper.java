package cargopilot.backend.catalog.application.mapper;

import cargopilot.backend.catalog.application.dto.program.ButtonResponse;
import cargopilot.backend.catalog.application.dto.program.SystemProgramResponse;
import cargopilot.backend.catalog.application.dto.role.StartingControlResponse;
import cargopilot.backend.catalog.application.dto.role.StartingRoleResponse;
import cargopilot.backend.catalog.domain.model.Program;
import cargopilot.backend.catalog.domain.model.ProgramControl;
import cargopilot.backend.catalog.domain.model.StartingRole;
import cargopilot.backend.platform.api.MenuControl;
import cargopilot.backend.platform.api.MenuNode;
import java.util.List;
import java.util.Locale;
import org.mapstruct.Context;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;

@Mapper
public interface ProgramMapper {
    @Mapping(target = "reserved", constant = "false")
    @Mapping(target = "buttons", source = "buttons")
    SystemProgramResponse toResponse(Program program, long packages, List<ProgramControl> controls, List<MenuControl> buttons);

    /** @param program from the menu, because the catalog has no row for it */
    default SystemProgramResponse toReserved(MenuNode program) {
        return new SystemProgramResponse(program.code(), null, program.name(), false, false, false, true, false, null, 0, List.of(), List.of(), null);
    }

    ButtonResponse toButton(ProgramControl control);

    ButtonResponse toButton(MenuControl control);

    StartingRoleResponse toResponse(StartingRole role);

    @Mapping(target = "name", expression = "java(control.nameIn(locale))")
    StartingControlResponse toStarting(MenuControl control, String programName, boolean given, @Context Locale locale);
}
