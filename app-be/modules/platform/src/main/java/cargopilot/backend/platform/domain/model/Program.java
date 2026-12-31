package cargopilot.backend.platform.domain.model;

import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

/** A screen, the third level of the menu. A user sees it when one of their roles holds its permission. It has none while it is not built. Which page it opens is in the catalog. */
@Entity
@Table(schema = "platform")
public class Program extends MenuEntry {
    private String permission;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    private MenuGroup menuGroup;

    public boolean isBuilt() {
        return permission != null;
    }

    public MenuGroup getMenuGroup() {
        return menuGroup;
    }
}
