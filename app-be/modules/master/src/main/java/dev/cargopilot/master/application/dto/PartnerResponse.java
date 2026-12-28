package dev.cargopilot.master.application.dto;

import dev.cargopilot.common.time.UserTime;

public record PartnerResponse(Long id, String code, String name, String partnerGroup, String taxId, String address, String email, boolean active, int version,
        String createdBy, UserTime createdAt, String updatedBy, UserTime updatedAt) {}
