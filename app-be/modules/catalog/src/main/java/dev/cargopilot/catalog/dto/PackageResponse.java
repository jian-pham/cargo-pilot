package dev.cargopilot.catalog.dto;

import java.util.List;

/** @param tenants how many companies have it today, each by its own clock */
public record PackageResponse(Long id, String code, String name, int maxUsers, List<String> programs, long tenants, int version) {}
