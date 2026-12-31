package cargopilot.backend.platform.application.dto.menu;

/**
 * A group of the menu. Its code has the area it was made in in front, because it can stand beside one of another area.
 *
 * @param icon the name that an administrator chose, or null
 */
public record MenuEntryResponse(String code, String name, String icon) {}
