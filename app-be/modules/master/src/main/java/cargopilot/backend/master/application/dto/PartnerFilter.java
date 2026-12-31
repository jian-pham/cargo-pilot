package cargopilot.backend.master.application.dto;

import jakarta.validation.constraints.Size;

/** What a list of partners is narrowed to, besides the search. Empty means all. A code that nobody has finds nothing. */
public record PartnerFilter(@Size(max = 20) String partnerGroup) {
    public PartnerFilter {
        partnerGroup = partnerGroup == null ? "" : partnerGroup;
    }
}
