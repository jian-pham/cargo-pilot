package dev.cargopilot.platform.mapper;

import dev.cargopilot.platform.dto.RoleControlResponse;
import dev.cargopilot.platform.dto.RoleResponse;
import dev.cargopilot.platform.entity.Program;
import dev.cargopilot.platform.entity.ProgramControl;
import dev.cargopilot.platform.entity.Role;
import java.util.Locale;
import org.mapstruct.Context;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;

@Mapper
public interface RoleMapper {
    RoleResponse toResponse(Role role);

    /** @param program null when the control has none */
    @Mapping(target = "code", source = "control.code")
    @Mapping(target = "name", expression = "java(control.nameIn(locale))")
    @Mapping(target = "programCode", source = "control.programCode")
    @Mapping(target = "programName", expression = "java(program == null ? null : program.nameIn(locale))")
    RoleControlResponse toResponse(ProgramControl control, Program program, boolean given, @Context Locale locale);
}
