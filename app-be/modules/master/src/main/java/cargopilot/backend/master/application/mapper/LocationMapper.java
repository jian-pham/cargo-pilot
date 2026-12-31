package cargopilot.backend.master.application.mapper;

import cargopilot.backend.common.mapping.TextCleaner;
import cargopilot.backend.master.api.LocationRef;
import cargopilot.backend.master.application.dto.LocationChange;
import cargopilot.backend.master.application.dto.LocationResponse;
import cargopilot.backend.master.application.dto.NewLocation;
import cargopilot.backend.master.domain.model.Location;
import cargopilot.backend.master.domain.model.LocationKind;
import java.time.ZoneId;
import org.mapstruct.CollectionMappingStrategy;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.MappingTarget;

/** The kinds of an entity are worked out at each call, so they are set and never added to. */
@Mapper(uses = TextCleaner.class, collectionMappingStrategy = CollectionMappingStrategy.TARGET_IMMUTABLE)
public interface LocationMapper {
    LocationResponse toResponse(Location location);

    default LocationRef toRef(Location location) {
        var kinds = location.getKinds();
        return new LocationRef(location.getId(), location.getCode(), location.getName(), location.getCountry(), kinds.contains(LocationKind.SEAPORT),
                kinds.contains(LocationKind.AIRPORT), kinds.contains(LocationKind.INLAND), ZoneId.of(location.getTimeZone()), location.isActive());
    }

    @Mapping(target = "active", constant = "true")
    @Mapping(target = "country", source = "country")
    Location toEntity(NewLocation request, String country);

    /** Replaces every field a caller may set. */
    @Mapping(target = "code", ignore = true)
    @Mapping(target = "country", source = "country")
    void update(@MappingTarget Location location, LocationChange request, String country);
}
