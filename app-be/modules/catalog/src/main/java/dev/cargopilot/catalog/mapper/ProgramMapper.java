package dev.cargopilot.catalog.mapper;

import dev.cargopilot.catalog.dto.ButtonResponse;
import dev.cargopilot.catalog.dto.SystemProgramResponse;
import dev.cargopilot.catalog.entity.Program;
import dev.cargopilot.catalog.entity.ProgramControl;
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
    @Mapping(target = "name", expression = "java(named.nameIn(locale))")
    @Mapping(target = "nameEn", source = "named.nameEn")
    @Mapping(target = "nameVi", source = "named.nameVi")
    SystemProgramResponse toResponse(Program program, MenuNode named, long packages, List<ProgramControl> controls, @Context Locale locale);

    @Mapping(target = "name", expression = "java(control.nameIn(locale))")
    ButtonResponse toButton(ProgramControl control, @Context Locale locale);
}
