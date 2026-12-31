package cargopilot.backend.catalog.application.service.copy;

import cargopilot.backend.common.rules.Rule;
import cargopilot.backend.platform.api.AddedProgram;
import cargopilot.backend.platform.api.MenuValues;
import cargopilot.backend.platform.api.ProgramButton;
import cargopilot.backend.platform.api.ScreenButton;
import java.util.List;
import java.util.Map;
import java.util.Set;

/**
 * Everything that was read at one moment.
 *
 * @param names the main name of each program of the product, which the system administrator may have changed
 * @param aliases of every program that has one
 * @param urls of every program that has one
 * @param buttons of all programs
 * @param rules of every program that has some
 */
record Snapshot(Map<String, Company> companies, Map<String, ProgramState> programs, Map<String, String> names, Map<String, String> aliases, Map<String, String> urls,
        Release release, List<AddedProgram> added, List<ScreenButton> buttons, List<MenuValues> menu, Map<String, List<Rule>> rules) {
    static final Snapshot EMPTY =
            new Snapshot(Map.of(), Map.of(), Map.of(), Map.of(), Map.of(), new Release(Set.of(), Set.of()), List.of(), List.of(), List.of(), Map.of());

    /** @param sold only a package gives it to a company */
    record ProgramState(boolean sold, boolean active) {}

    /** What releases brought, for the comparison with each company's database. */
    record Release(Set<String> programs, Set<ProgramButton> buttons) {}
}
