package cargopilot.backend.platform.api;

import java.util.Set;

/** The programs with which a company manages itself. Without one of them nobody there could undo a mistake, so none is ever hidden or turned off. */
public final class NeededPrograms {
    private static final Set<String> CODES = Set.of("ADM_ORG_OFC", "ADM_ORG_USR", "ADM_ORG_ROL", "ADM_MNU_MST", "ADM_MNU_PGM", "ADM_MNU_ROL");

    private NeededPrograms() {}

    public static boolean contains(String program) {
        return CODES.contains(program);
    }
}
