package dev.cargopilot.platform.api;

import dev.cargopilot.common.i18n.Language;
import java.util.Locale;

/**
 * One entry of a menu, with everything decided.
 *
 * @param code of a group with the area it was made in, such as ADM_ORG. It stays when the group moves
 * @param parentCode the area of a group, the group of a program, null for an area
 * @param icon a name for the frontend, or null. Only an area has one
 * @param hidden what was set. {@link MenuTree#isHidden} says what counts
 */
public record MenuNode(MenuKind kind, String code, String parentCode, String nameEn, String nameVi, String icon, int sortOrder, boolean hidden) {
    /** English unless the reader reads Vietnamese. */
    public String nameIn(Locale locale) {
        return Language.of(locale) == Language.VIETNAMESE ? nameVi : nameEn;
    }
}
