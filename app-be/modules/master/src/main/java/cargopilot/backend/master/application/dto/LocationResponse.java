package cargopilot.backend.master.application.dto;

import cargopilot.backend.master.domain.model.LocationKind;
import java.util.Set;

public record LocationResponse(Long id, String code, String name, String country, Set<LocationKind> kinds, String timeZone, boolean active, int version) {}
