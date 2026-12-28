package dev.cargopilot.master.application.dto;

import dev.cargopilot.master.domain.model.LocationKind;
import java.util.Set;

public record LocationResponse(Long id, String code, String name, String country, Set<LocationKind> kinds, String timeZone, boolean active, int version) {}
