package dev.cargopilot.platform.api;

import java.util.List;
import java.util.Map;

/**
 * The menu that every company starts from: that of the product with what the system administrator changed. The catalog module
 * supplies it, because platform must not ask it. It is asked on every page load, so the answer comes from memory.
 */
public interface StandardMenu {
    MenuTree menu();

    /** Those that the system administrator added. The menu has them already. */
    List<AddedProgram> added();

    /** Which page of the frontend a program opens, by its code. One without a page is not in it. */
    Map<String, String> pages();

    /** What the address shows instead of the code of a program, by that code. One without a url is not in it. */
    Map<String, String> urls();
}
