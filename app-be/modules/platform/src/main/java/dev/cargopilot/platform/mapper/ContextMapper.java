package dev.cargopilot.platform.mapper;

import dev.cargopilot.common.web.RequestContext;
import dev.cargopilot.platform.dto.ContextResponse;
import dev.cargopilot.platform.dto.ProgramResponse;
import dev.cargopilot.platform.entity.Program;
import java.util.List;
import java.util.Locale;
import org.mapstruct.Context;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;

@Mapper
public interface ContextMapper {
    ContextResponse toResponse(RequestContext caller, List<Program> programs, @Context Locale locale);

    @Mapping(target = "name", expression = "java(program.nameIn(locale))")
    ProgramResponse toResponse(Program program, @Context Locale locale);
}
