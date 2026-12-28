package dev.cargopilot.master.application.mapper;

import dev.cargopilot.common.mapping.TextCleaner;
import dev.cargopilot.master.api.LocationRef;
import dev.cargopilot.master.application.dto.LocationChange;
import dev.cargopilot.master.application.dto.LocationResponse;
import dev.cargopilot.master.application.dto.NewLocation;
import dev.cargopilot.master.domain.model.Location;
import dev.cargopilot.master.domain.model.LocationKind;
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
