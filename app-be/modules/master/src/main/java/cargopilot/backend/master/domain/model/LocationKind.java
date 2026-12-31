package cargopilot.backend.master.domain.model;

/** What a location is used for. One can be several, such as a city with a seaport and an airport. */
public enum LocationKind {
    SEAPORT,
    AIRPORT,
    /** A depot, a rail terminal, a warehouse. */
    INLAND
}
