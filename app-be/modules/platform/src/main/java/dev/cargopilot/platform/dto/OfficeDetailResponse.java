package dev.cargopilot.platform.dto;

/** @param activeUsers while there are any, the office cannot be made inactive */
public record OfficeDetailResponse(long id, String code, String name, String timeZone, long activeUsers, boolean active, int version) {}
