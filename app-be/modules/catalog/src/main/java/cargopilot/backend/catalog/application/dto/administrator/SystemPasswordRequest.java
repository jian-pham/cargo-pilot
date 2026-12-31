package cargopilot.backend.catalog.application.dto.administrator;

import jakarta.validation.constraints.NotBlank;

/** @param token the part of the link after the #. SignIn checks the length of the password */
public record SystemPasswordRequest(@NotBlank String token, @NotBlank String password) {}
