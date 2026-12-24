package dev.cargopilot.catalog.mapper;

import dev.cargopilot.catalog.dto.ButtonResponse;
import dev.cargopilot.catalog.dto.StartingControlResponse;
import dev.cargopilot.catalog.dto.StartingRoleResponse;
import dev.cargopilot.catalog.dto.SystemProgramResponse;
import dev.cargopilot.catalog.entity.Program;
import dev.cargopilot.catalog.entity.ProgramControl;
import dev.cargopilot.catalog.entity.StartingRole;
import dev.cargopilot.platform.api.MenuNode;
import java.util.List;
import java.util.Locale;
import org.mapstruct.Context;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;

@Mapper
public interface ProgramMapper {
    /** @param named the program with the names that count */
    @Mapping(target = "code", source = "program.code")
    @Mapping(target = "name", source = "named.name")
    @Mapping(target = "names", source = "named.names")
    @Mapping(target = "reserved", constant = "false")
    SystemProgramResponse toResponse(Program program, MenuNode named, long packages, List<ProgramControl> controls);

    /** @param program from the menu, because the catalog has no row for it */
    default SystemProgramResponse toReserved(MenuNode program) {
        return new SystemProgramResponse(program.code(), program.name(), program.names(), false, false, false, true, false, 0, List.of(), null);
    }

    ButtonResponse toButton(ProgramControl control);

    StartingRoleResponse toResponse(StartingRole role);

    @Mapping(target = "name", expression = "java(control.nameIn(locale))")
    StartingControlResponse toStarting(ProgramControl control, String programName, boolean given, @Context Locale locale);
}
