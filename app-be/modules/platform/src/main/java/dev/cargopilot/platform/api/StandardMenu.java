package dev.cargopilot.platform.api;

import java.util.List;

/**
 * The menu that every company starts from: that of the product with what the system administrator changed. The catalog module
 * supplies it, because platform must not ask it. It is asked on every page load, so the answer comes from memory.
 */
public interface StandardMenu {
    MenuTree menu();

    /** Those that the system administrator added. The menu has them already. */
    List<AddedProgram> added();
}
