package dev.cargopilot.platform.entity;

import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

/** A screen, the third level of the menu. A user sees it when one of their roles holds its permission. It has none, and no path, while it is not built. */
@Entity
@Table(schema = "platform")
public class Program extends MenuEntry {
    private String path;
    private String permission;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    private MenuGroup menuGroup;

    public String getPath() {
        return path;
    }

    public boolean isBuilt() {
        return permission != null;
    }

    public MenuGroup getMenuGroup() {
        return menuGroup;
    }
}
