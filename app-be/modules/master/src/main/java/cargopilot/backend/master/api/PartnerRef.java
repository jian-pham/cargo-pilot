package cargopilot.backend.master.api;

/** What another module may know about a trade partner. Whether an inactive one is acceptable is the caller's rule. */
public record PartnerRef(long id, String code, String name, boolean active) {}
