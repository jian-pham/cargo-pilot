package cargopilot.backend.platform.application.mapper;

import cargopilot.backend.common.i18n.Names;
import cargopilot.backend.common.settings.OwnSettings;
import cargopilot.backend.common.web.RequestContext;
import cargopilot.backend.platform.api.MenuControl;
import cargopilot.backend.platform.api.MenuNode;
import cargopilot.backend.platform.api.ScreenButton;
import cargopilot.backend.platform.application.dto.menu.AreaResponse;
import cargopilot.backend.platform.application.dto.menu.BoughtProgramResponse;
import cargopilot.backend.platform.application.dto.menu.ContextResponse;
import cargopilot.backend.platform.application.dto.menu.MenuEntryResponse;
import cargopilot.backend.platform.application.dto.menu.ProgramResponse;
import cargopilot.backend.platform.application.dto.menu.ScreenButtonResponse;
import cargopilot.backend.platform.application.dto.office.OfficeResponse;
import cargopilot.backend.platform.application.dto.role.ControlResponse;
import cargopilot.backend.platform.domain.model.Office;
import java.util.List;
import java.util.Locale;
import org.mapstruct.Context;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;

@Mapper
public interface ContextMapper {
    @Mapping(target = "office", source = "office")
    @Mapping(target = "tenantName", source = "tenantName")
    ContextResponse toResponse(RequestContext caller, String tenantName, Office office, List<ProgramResponse> programs, OwnSettings settings);

    @Mapping(target = "timeZone", expression = "java(office.getTimeZone().getId())")
    OfficeResponse toResponse(Office office);

    @Mapping(target = "code", source = "program.code")
    @Mapping(target = "name", expression = "java(program.nameIn(locale))")
    @Mapping(target = "icon", source = "program.icon")
    @Mapping(target = "hidden", source = "hidden")
    ProgramResponse toResponse(MenuNode program, String url, AreaResponse area, MenuEntryResponse group, List<MenuControl> controls, List<ScreenButton> buttons, boolean hidden, @Context Locale locale);

    @Mapping(target = "code", source = "program.code")
    @Mapping(target = "name", expression = "java(program.nameIn(locale))")
    BoughtProgramResponse toBought(MenuNode program, AreaResponse area, MenuEntryResponse group, List<MenuControl> controls, @Context Locale locale);

    List<ControlResponse> toControls(List<MenuControl> controls, @Context Locale locale);

    @Mapping(target = "name", expression = "java(control.nameIn(locale))")
    ControlResponse toResponse(MenuControl control, @Context Locale locale);

    default ScreenButtonResponse toButton(ScreenButton button, @Context Locale locale) {
        var values = button.values();
        var group = button.group() == null ? null : new ScreenButtonResponse.Group(button.group().id(), button.group().nameIn(locale), button.group().menu());
        return new ScreenButtonResponse(values.id(), values.function(), values.target(), Names.in(locale, values.name(), values.names()), values.icon(), values.style(), values.place(),
                group, values.conditions(), values.otherwise(), Names.in(locale, values.reason(), values.reasons()));
    }

    @Mapping(target = "name", expression = "java(area.nameIn(locale))")
    AreaResponse toArea(MenuNode area, @Context Locale locale);

    @Mapping(target = "name", expression = "java(group.nameIn(locale))")
    MenuEntryResponse toGroup(MenuNode group, @Context Locale locale);
}
