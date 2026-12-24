package dev.cargopilot.master.dto;

import dev.cargopilot.master.constant.LocationKind;

/** What a list of locations is narrowed to, besides the search. Null means all. */
public record LocationFilter(LocationKind kind, Boolean active) {}
