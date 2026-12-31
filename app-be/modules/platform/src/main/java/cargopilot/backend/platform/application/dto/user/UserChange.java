package cargopilot.backend.platform.application.dto.user;

import cargopilot.backend.common.i18n.SupportedLanguage;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.util.Set;

/** @param email may be missing only for somebody who is inactive then: users from before there were addresses have none */
public record UserChange(
        @NotBlank @Size(max = 100) String displayName,
        @Email @Size(max = 200) String email,
        @NotBlank String office,
        @NotEmpty Set<@NotNull String> roles,
        @NotNull @SupportedLanguage String language,
        @NotNull Boolean active,
        int version) {}
