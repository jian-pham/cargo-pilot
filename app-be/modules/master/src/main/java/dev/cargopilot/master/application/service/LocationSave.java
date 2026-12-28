package dev.cargopilot.master.application.service;

import dev.cargopilot.common.error.FieldError;
import dev.cargopilot.common.i18n.Countries;
import dev.cargopilot.common.rules.RecordFields;
import dev.cargopilot.common.saving.SaveSteps;
import dev.cargopilot.common.saving.Saving;
import dev.cargopilot.common.time.TimeZones;
import dev.cargopilot.master.application.dto.LocationChange;
import dev.cargopilot.master.application.dto.NewLocation;
import dev.cargopilot.master.application.mapper.LocationMapper;
import dev.cargopilot.master.application.port.out.LocationStore;
import dev.cargopilot.master.domain.model.Location;
import dev.cargopilot.master.domain.model.LocationCode;
import dev.cargopilot.master.domain.model.LocationKind;
import java.util.Set;
import java.util.stream.Collectors;
import org.springframework.stereotype.Component;

/** Rule numbers: app-document/01-business/locations.md. */
@Component
class LocationSave implements SaveSteps<NewLocation, LocationChange, Location> {
    /** Only asked: the source requires every field that can be empty, so there is nothing to fill in. */
    private static final RecordFields<Location> FIELDS = RecordFields.<Location>of("MDM_LOC_LCN", NewLocation.class)
            .text("code", Location::getCode)
            .text("name", Location::getName)
            .text("country", Location::getCountry)
            // In the order of LocationKind, with spaces: a comma stands between the values of "is one of".
            .text("kinds", location -> location.getKinds().stream().map(LocationKind::name).collect(Collectors.joining(" ")))
            .text("timeZone", Location::getTimeZone)
            .yesNo("active", Location::isActive);

    private final LocationStore repository;
    private final LocationMapper mapper;

    LocationSave(LocationStore repository, LocationMapper mapper) {
        this.repository = repository;
        this.mapper = mapper;
    }

    @Override
    public String name() {
        return "location";
    }

    @Override
    public LocationStore repository() {
        return repository;
    }

    @Override
    public RecordFields<Location> fields() {
        return FIELDS;
    }

    @Override
    public Location create(NewLocation body) {
        return mapper.toEntity(body, country(body.code(), body.country()));
    }

    @Override
    public void change(Location location, LocationChange body) {
        mapper.update(location, body, country(location.getCode(), body.country()));
    }

    /** Rule 3: a UN/LOCODE begins with its country, so it need not be sent. */
    private static String country(String code, String sent) {
        return sent == null && !LocationCode.isOwn(code) ? LocationCode.countryOf(code) : sent;
    }

    @Override
    public void check(Saving<Location> saving) {
        var location = saving.record();
        boolean own = LocationCode.isOwn(location.getCode());
        checkCountry(saving, own);
        // Rule 2.
        if (own && !location.getKinds().equals(Set.of(LocationKind.INLAND))) {
            saving.wrong("kinds", FieldError.INVALID);
        }
        if (TimeZones.find(location.getTimeZone()).isEmpty()) {
            saving.wrong("timeZone", FieldError.INVALID);
        }
    }

    /** Rule 3. */
    private static void checkCountry(Saving<Location> saving, boolean own) {
        var location = saving.record();
        String country = location.getCountry();
        if (own && country == null) {
            saving.wrong("country", FieldError.MISSING);
        } else if (own && !Countries.exists(country)) {
            saving.wrong("country", FieldError.INVALID);
        } else if (!own && !Countries.exists(LocationCode.countryOf(location.getCode()))) {
            // In a UN/LOCODE the wrong country is a wrong code.
            saving.wrong("code", FieldError.INVALID);
        } else if (!own && !LocationCode.countryOf(location.getCode()).equals(country)) {
            saving.wrong("country", FieldError.INVALID);
        }
    }
}
