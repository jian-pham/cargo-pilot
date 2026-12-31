package cargopilot.backend.catalog.application.port.in;

import cargopilot.backend.platform.api.MenuChange;
import cargopilot.backend.platform.api.MenuChanges;
import cargopilot.backend.platform.api.MenuEntry;
import cargopilot.backend.platform.api.MenuKind;
import java.util.List;

/** The menu that every company starts from. Each change is logged. */
public interface StandardMenuService {
    /** Every entry in the order of the menu, hidden ones too. */
    List<MenuEntry> entries();

    /** Sets what {@code body} names. A code that nobody has yet makes an area or a group of the standard. */
    MenuEntry change(MenuKind kind, String code, MenuChange body);

    /** Saves what was changed in the whole table, or nothing. Answers those entries, the added ones first. */
    List<MenuEntry> save(MenuChanges body);

    /** Deletes an entry of the standard itself, which must be empty, and takes any other back to the product. */
    void remove(MenuKind kind, String code);
}
