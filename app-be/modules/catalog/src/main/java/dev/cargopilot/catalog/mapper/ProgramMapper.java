package dev.cargopilot.catalog.mapper;

import dev.cargopilot.catalog.dto.ButtonResponse;
import dev.cargopilot.catalog.dto.StartingControlResponse;
import dev.cargopilot.catalog.dto.StartingRoleResponse;
import dev.cargopilot.catalog.dto.SystemProgramResponse;
import dev.cargopilot.catalog.entity.Program;
import dev.cargopilot.catalog.entity.ProgramControl;
import dev.cargopilot.catalog.entity.StartingRole;
import dev.cargopilot.platform.api.MenuControl;
import dev.cargopilot.platform.api.MenuNode;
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
