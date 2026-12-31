package cargopilot.backend.platform.application.dto.role;

/**
 * One control of the company's package, in the order of the menu.
 *
 * @param programCode null, as is the name, while there is no screen for it yet
 * @param given whether the role has it
 * @param shared another button of the screen needs the same right: without this one, only the button is gone
 */
public record RoleControlResponse(String code, String name, String programCode, String programName, boolean given, boolean shared) {}
