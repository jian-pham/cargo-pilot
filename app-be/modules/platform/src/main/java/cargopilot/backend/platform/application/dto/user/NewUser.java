package cargopilot.backend.platform.application.dto.user;

import cargopilot.backend.common.i18n.SupportedLanguage;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.util.Set;

/**
 * The login id can never be changed later: the history names people by it.
 *
 * @param office the code of an active one
 * @param roles codes
 */
public record NewUser(
        @NotBlank @Size(max = 50) @Pattern(regexp = "[A-Za-z0-9._@-]*") String loginId,
        @NotBlank @Size(max = 100) String displayName,
        @NotBlank @Email @Size(max = 200) String email,
        @NotBlank String office,
        @NotEmpty Set<@NotNull String> roles,
        @NotNull @SupportedLanguage String language) {}
