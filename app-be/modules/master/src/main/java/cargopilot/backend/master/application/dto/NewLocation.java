package cargopilot.backend.master.application.dto;

import cargopilot.backend.master.domain.model.LocationCode;
import cargopilot.backend.master.domain.model.LocationKind;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.util.Set;

/**
 * @param country may be absent with a UN/LOCODE, which begins with it
 * @param timeZone a name such as Asia/Ho_Chi_Minh, never an offset
 */
public record NewLocation(
        @NotBlank @Pattern(regexp = LocationCode.FORM) String code,
        @NotBlank @Size(max = 100) String name,
        String country,
        @NotEmpty Set<@NotNull LocationKind> kinds,
        @NotBlank String timeZone) {}
