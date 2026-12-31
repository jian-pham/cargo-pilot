package cargopilot.backend.platform.application.mapper;

import cargopilot.backend.platform.api.MenuControl;
import cargopilot.backend.platform.api.MenuNode;
import cargopilot.backend.platform.application.dto.role.RoleControlResponse;
import cargopilot.backend.platform.application.dto.role.RoleResponse;
import cargopilot.backend.platform.domain.model.Role;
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
    @Mapping(target = "shared", source = "control.shared")
    RoleControlResponse toResponse(MenuControl control, MenuNode program, boolean given, @Context Locale locale);
}
