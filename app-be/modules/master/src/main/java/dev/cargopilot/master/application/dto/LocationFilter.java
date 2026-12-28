package dev.cargopilot.master.application.dto;

import dev.cargopilot.master.domain.model.LocationKind;

/** What a list of locations is narrowed to, besides the search. Null means all. */
public record LocationFilter(LocationKind kind, Boolean active) {}
