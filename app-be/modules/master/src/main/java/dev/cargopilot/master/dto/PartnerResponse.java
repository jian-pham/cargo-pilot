package dev.cargopilot.master.dto;

public record PartnerResponse(Long id, String code, String name, String taxId, String address, String email, boolean active, int version) {}
