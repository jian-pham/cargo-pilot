package cargopilot.backend.platform.api;

import java.util.List;
import java.util.Set;

/** What the release itself brings, which its migrations wrote into the database of each company. */
public interface ProductMenuService {
    /**
     * @param programs the codes of those that are built
     * @param buttons those that a screen has
     */
    record Product(List<MenuNode> menu, Set<String> programs, Set<ProgramButton> buttons) {}

    /** From the database of the current company. */
    Product read();
}
