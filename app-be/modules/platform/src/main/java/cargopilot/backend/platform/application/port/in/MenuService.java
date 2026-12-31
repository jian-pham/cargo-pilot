package cargopilot.backend.platform.application.port.in;

import cargopilot.backend.common.web.RequestContext;
import cargopilot.backend.platform.api.MenuChange;
import cargopilot.backend.platform.api.MenuChanges;
import cargopilot.backend.platform.api.MenuEntry;
import cargopilot.backend.platform.api.MenuKind;
import cargopilot.backend.platform.application.dto.menu.BoughtProgramResponse;
import java.util.List;

/** The menu of the company: the standard, with what its administrator changed. */
public interface MenuService {
    /** Every entry in the order of the menu, hidden ones too. */
    List<MenuEntry> entries();

    /** Sets what {@code body} names. A code that nobody has yet makes an area or a group of the company's own. */
    MenuEntry change(MenuKind kind, String code, MenuChange body, RequestContext caller);

    /** Saves what was changed in the whole table, or nothing. Answers those entries, the added ones first, without the deleted ones. */
    List<MenuEntry> save(MenuChanges body, RequestContext caller);

    /** Deletes an own entry, which must be empty, and takes any other back to the standard. */
    void remove(MenuKind kind, String code, RequestContext caller);

    /** The whole menu back to the standard. Own areas and groups go too. */
    void removeAll(RequestContext caller);

    /** The screens that the company can use, with all their controls. */
    List<BoughtProgramResponse> programs(RequestContext caller);
}
