package cargopilot.backend.platform.application.dto.menu;

/**
 * An area of the menu.
 *
 * @param icon the name that an administrator chose, or null: the frontend then has one for the areas of the product
 */
public record AreaResponse(String code, String name, String icon) {}
