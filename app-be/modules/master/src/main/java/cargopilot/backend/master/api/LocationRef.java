package cargopilot.backend.master.api;

import java.time.ZoneId;

/** What another module may know about a location. Whether an inactive one, or one that is no seaport, is acceptable is the caller's rule. */
public record LocationRef(long id, String code, String name, String country, boolean seaport, boolean airport, boolean inland, ZoneId timeZone, boolean active) {}
