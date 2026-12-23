package dev.cargopilot.platform.dto;

/**
 * One control of the company's package, in the order of the menu.
 *
 * @param programCode null, as is the name, while there is no screen for it yet
 * @param given whether the role has it
 */
public record RoleControlResponse(String code, String name, String programCode, String programName, boolean given) {}
