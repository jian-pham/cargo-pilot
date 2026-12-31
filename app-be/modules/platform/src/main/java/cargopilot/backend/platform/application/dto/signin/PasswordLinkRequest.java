package cargopilot.backend.platform.application.dto.signin;

import jakarta.validation.constraints.NotBlank;

/** @param tenant the part of the link after the # and before the first dot, and {@code token} what follows it. SignIn checks the password */
public record PasswordLinkRequest(@NotBlank String tenant, @NotBlank String token, @NotBlank String password) {}
