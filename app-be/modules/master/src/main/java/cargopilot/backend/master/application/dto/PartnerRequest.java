package cargopilot.backend.master.application.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record PartnerRequest(
        @NotBlank @Size(max = 20) @Pattern(regexp = "[A-Z0-9-]*") String code,
        @NotBlank @Size(max = 200) String name,
        @Size(max = 20) String partnerGroup, @Size(max = 30) String taxId, @Size(max = 500) String address, @Email @Size(max = 200) String email,
        boolean active, int version) {}
