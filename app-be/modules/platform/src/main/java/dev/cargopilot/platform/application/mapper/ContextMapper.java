package dev.cargopilot.platform.application.mapper;

import dev.cargopilot.common.i18n.Names;
import dev.cargopilot.common.settings.OwnSettings;
import dev.cargopilot.common.web.RequestContext;
import dev.cargopilot.platform.api.MenuControl;
import dev.cargopilot.platform.api.MenuNode;
import dev.cargopilot.platform.api.ScreenButton;
import dev.cargopilot.platform.application.dto.menu.AreaResponse;
import dev.cargopilot.platform.application.dto.menu.BoughtProgramResponse;
import dev.cargopilot.platform.application.dto.menu.ContextResponse;
import dev.cargopilot.platform.application.dto.menu.MenuEntryResponse;
import dev.cargopilot.platform.application.dto.menu.ProgramResponse;
import dev.cargopilot.platform.application.dto.menu.ScreenButtonResponse;
import dev.cargopilot.platform.application.dto.office.OfficeResponse;
import dev.cargopilot.platform.application.dto.role.ControlResponse;
import dev.cargopilot.platform.domain.model.Office;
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
