package cargopilot.backend.platform.application.dto.role;

/** Something the user may do on a screen. {@code code} is the permission, such as partner:write. */
public record ControlResponse(String code, String name) {}
