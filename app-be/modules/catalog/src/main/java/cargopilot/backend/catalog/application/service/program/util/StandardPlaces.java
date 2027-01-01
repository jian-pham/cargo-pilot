package cargopilot.backend.catalog.application.service.program.util;

import cargopilot.backend.catalog.application.port.out.SoldProgramStore;
import cargopilot.backend.catalog.application.port.out.StandardMenuStore;
import cargopilot.backend.catalog.application.service.copy.CatalogCopy;
import cargopilot.backend.catalog.domain.model.MenuSetting;
import cargopilot.backend.catalog.domain.model.Program;
import cargopilot.backend.platform.api.AddedProgram;
import cargopilot.backend.platform.api.MenuKind;
import cargopilot.backend.platform.api.MenuNode;
import cargopilot.backend.platform.api.MenuValues;
import java.util.stream.Stream;
import org.springframework.stereotype.Component;

/** Where a program stands in the standard menu, and what that menu has set for its code. */
@Component
public class StandardPlaces {
    private static final int STEP = 10;

    private final SoldProgramStore programs;
    private final StandardMenuStore settings;
    private final CatalogCopy copy;

    StandardPlaces(SoldProgramStore programs, StandardMenuStore settings, CatalogCopy copy) {
        this.programs = programs;
        this.settings = settings;
        this.copy = copy;
    }

    /** The place after the last program of the group that the code names. */
    public int endOf(String code) {
        String group = AddedProgram.groupOf(code);
        var inMenu = copy.menu().inOrder().stream().filter(node -> node.kind() == MenuKind.PROGRAM && group.equals(node.parentCode()) && !node.code().equals(code)).map(MenuNode::sortOrder);
        // The menu in memory does not know those that the same save has added.
        var added = programs.findAllByOrderByName().stream().filter(one -> one.isOwn() && !one.getCode().equals(code) && group.equals(AddedProgram.groupOf(one.getCode()))).map(Program::getSortOrder);
        return Stream.concat(inMenu, added).mapToInt(Integer::intValue).max().orElse(0) + STEP;
    }

    /** What the standard menu had set for a code that the product reserves, or for one that was deleted. */
    public void forget(String code) {
        settings.findByKindAndCode(MenuKind.PROGRAM, code).ifPresent(settings::delete);
        settings.flush();
    }

    /** So that the menu follows the main name. */
    public void forgetName(String code) {
        settings.findByKindAndCode(MenuKind.PROGRAM, code).ifPresent(setting -> {
            var had = setting.values();
            setting.set(new MenuValues(had.kind(), had.code(), had.parentCode(), null, had.names(), had.icon(), had.sortOrder(), had.hidden()));
            if (setting.values().isEmpty()) {
                settings.delete(setting);
            }
            settings.flush();
        });
    }

    /** @param toOtherGroup whether the new code names another group than the old one */
    public void move(String had, String code, boolean toOtherGroup) {
        settings.findByKindAndCode(MenuKind.PROGRAM, had).ifPresent(row -> {
            var values = row.values();
            settings.delete(row);
            var moved = new MenuSetting(MenuKind.PROGRAM, code);
            // An order among the others of the old group says nothing in the new one.
            var order = toOtherGroup && values.parentCode() == null ? null : values.sortOrder();
            moved.set(new MenuValues(MenuKind.PROGRAM, code, values.parentCode(), values.name(), values.names(), values.icon(), order, values.hidden()));
            if (!moved.values().isEmpty()) {
                settings.save(moved);
            }
        });
    }
}
