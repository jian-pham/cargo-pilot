package cargopilot.backend.platform.api;

import java.util.List;
import java.util.Map;

/**
 * A program that the system administrator added. Only the catalog has it, no database of a company.
 *
 * @param sortOrder its place in the group that its code names
 */
public record AddedProgram(String code, String name, Map<String, String> names, int sortOrder, List<MenuControl> controls) {
    /** Such as ACC_OPR_INV, or ACC_OPR_INV_002 for a further version. No part is NEW (ADR 0025). */
    public static final String CODE = "(?!([A-Z]{3}_){0,2}NEW(_|$))[A-Z]{3}_[A-Z]{3}_[A-Z]{3}(_0(0[2-9]|[1-9][0-9]))?";
    private static final int LETTERS_OF_GROUP = 7;

    public static String groupOf(String code) {
        return code.substring(0, LETTERS_OF_GROUP);
    }

    /** Out of the menu until the standard shows it, like every program. */
    public MenuNode toNode() {
        return new MenuNode(MenuKind.PROGRAM, code, groupOf(code), name, names, null, sortOrder, true);
    }
}
