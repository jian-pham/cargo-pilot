package dev.cargopilot.platform.mapper;

import dev.cargopilot.common.web.RequestContext;
import dev.cargopilot.platform.dto.ContextResponse;
import dev.cargopilot.platform.dto.ControlResponse;
import dev.cargopilot.platform.dto.MenuEntryResponse;
import dev.cargopilot.platform.dto.ProgramResponse;
import dev.cargopilot.platform.dto.OfficeResponse;
import dev.cargopilot.platform.entity.MenuEntry;
import dev.cargopilot.platform.entity.Office;
import dev.cargopilot.platform.entity.Program;
import dev.cargopilot.platform.entity.ProgramControl;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import org.mapstruct.Context;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;

@Mapper
public interface ContextMapper {
    @Mapping(target = "office", source = "office")
    @Mapping(target = "tenantName", source = "tenantName")
    ContextResponse toResponse(RequestContext caller, String tenantName, Office office, List<Program> programs, Map<String, String> shortcuts,
            @Context Map<String, List<ProgramControl>> controls, @Context Locale locale);

    @Mapping(target = "timeZone", expression = "java(office.getTimeZone().getId())")
    OfficeResponse toResponse(Office office);

    @Mapping(target = "name", expression = "java(program.nameIn(locale))")
    @Mapping(target = "group", source = "menuGroup")
    @Mapping(target = "area", source = "menuGroup.menuArea")
    @Mapping(target = "controls", expression = "java(toControls(controls.getOrDefault(program.getCode(), List.of()), locale))")
    ProgramResponse toResponse(Program program, @Context Map<String, List<ProgramControl>> controls, @Context Locale locale);

    List<ControlResponse> toControls(List<ProgramControl> controls, @Context Locale locale);

    @Mapping(target = "name", expression = "java(control.nameIn(locale))")
    ControlResponse toResponse(ProgramControl control, @Context Locale locale);

    @Mapping(target = "name", expression = "java(entry.nameIn(locale))")
    MenuEntryResponse toResponse(MenuEntry entry, @Context Locale locale);
}
