package dev.cargopilot.master.dto;

import dev.cargopilot.master.constant.LocationKind;
import java.util.Set;

public record LocationResponse(Long id, String code, String name, String country, Set<LocationKind> kinds, String timeZone, boolean active, int version) {}
