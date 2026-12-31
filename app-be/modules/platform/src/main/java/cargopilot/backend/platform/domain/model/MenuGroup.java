package cargopilot.backend.platform.domain.model;

import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

/** The second level of the menu. It holds the screens. */
@Entity
@Table(schema = "platform")
public class MenuGroup extends MenuEntry {
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    private MenuArea menuArea;

    public MenuArea getMenuArea() {
        return menuArea;
    }
}
