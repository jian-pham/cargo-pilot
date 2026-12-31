package cargopilot.backend.catalog.application.dto.customer;

import cargopilot.backend.catalog.domain.model.Codes;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record NewCustomer(
        @NotBlank @Size(max = Codes.MAX_LENGTH) @Pattern(regexp = Codes.PATTERN) String code,
        @NotBlank @Size(max = 200) String name,
        @Size(max = 200) String contact) {}
