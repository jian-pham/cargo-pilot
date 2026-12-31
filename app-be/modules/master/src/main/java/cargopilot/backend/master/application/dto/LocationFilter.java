package cargopilot.backend.master.application.dto;

import cargopilot.backend.master.domain.model.LocationKind;

/** What a list of locations is narrowed to, besides the search. Null means all. */
public record LocationFilter(LocationKind kind, Boolean active) {}
