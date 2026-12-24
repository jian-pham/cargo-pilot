package dev.cargopilot.master.service.impl;

import dev.cargopilot.common.error.FieldError;
import dev.cargopilot.common.error.Problem;
import dev.cargopilot.common.history.ChangeResponse;
import dev.cargopilot.common.history.History;
import dev.cargopilot.common.i18n.Countries;
import dev.cargopilot.common.paging.PageQuery;
import dev.cargopilot.common.paging.PageResult;
import dev.cargopilot.common.settings.CompanySettings;
import dev.cargopilot.common.time.TimeZones;
import dev.cargopilot.common.web.RequestContext;
import dev.cargopilot.master.api.LocationLookup;
import dev.cargopilot.master.api.LocationRef;
import dev.cargopilot.master.constant.LocationCode;
import dev.cargopilot.master.constant.LocationKind;
import dev.cargopilot.master.dto.LocationChange;
import dev.cargopilot.master.dto.LocationFilter;
import dev.cargopilot.master.dto.LocationResponse;
import dev.cargopilot.master.dto.NewLocation;
import dev.cargopilot.master.entity.Location;
import dev.cargopilot.master.mapper.LocationMapper;
import dev.cargopilot.master.repository.LocationRepository;
import dev.cargopilot.master.service.LocationService;
import java.util.Collection;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Rule numbers: app-document/01-business/locations.md. */
@Service
@Transactional(readOnly = true)
class LocationServiceImpl implements LocationService, LocationLookup {
    private static final Sort BY_CODE = Sort.by("code");

    private final LocationRepository locations;
    private final LocationMapper mapper;
    private final History history;
    private final CompanySettings settings;

    LocationServiceImpl(LocationRepository locations, LocationMapper mapper, History history, CompanySettings settings) {
        this.locations = locations;
        this.mapper = mapper;
        this.history = history;
        this.settings = settings;
    }

    @Override
    public PageResult<LocationResponse> list(PageQuery asked, LocationFilter filter, RequestContext caller) {
        var query = asked.orSize(() -> settings.pageSize("MDM_LOC_LCN"));
        var found = locations.search(query.like(), Countries.named(query.q(), caller.locale()), filter.kind() == null ? "" : filter.kind().name(),
                filter.active() == null ? List.of(true, false) : List.of(filter.active()), query.toPageable(BY_CODE));
        return PageResult.of(query, found, mapper::toResponse);
    }

    @Override
    public LocationResponse get(long id) {
        return mapper.toResponse(existing(id));
    }

    @Override
    public PageResult<ChangeResponse> history(long id, PageQuery query) {
        return history.changesOf(Location.class, existing(id).getId(), query);
    }

    @Override
    @Transactional
    public LocationResponse create(NewLocation body) {
        return save(mapper.toEntity(body, checked(body.code(), body.country(), body.kinds(), body.timeZone())));
    }

    @Override
    @Transactional
    public LocationResponse update(long id, LocationChange body) {
        var location = existing(id);
        Problem.checkVersion(body.version(), location.getVersion());
        mapper.update(location, body, checked(location.getCode(), body.country(), body.kinds(), body.timeZone()));
        return save(location);
    }

    @Override
    public Optional<LocationRef> find(long id) {
        return locations.findById(id).map(mapper::toRef);
    }

    @Override
    public Map<Long, LocationRef> findAll(Collection<Long> ids) {
        return locations.findAllById(ids).stream().map(mapper::toRef).collect(Collectors.toMap(LocationRef::id, Function.identity()));
    }

    /** Refuses what the form of each value alone does not show, and answers the country. */
    private static String checked(String code, String country, Set<LocationKind> kinds, String timeZone) {
        boolean own = LocationCode.isOwn(code);
        String result = own ? country : LocationCode.countryOf(code);
        if (own && country == null) {
            throw Problem.field("country", FieldError.MISSING);
        }
        // Rule 3. In a UN/LOCODE the wrong country is a wrong code.
        require(Countries.exists(result), own ? "country" : "code");
        require(country == null || country.equals(result), "country");
        // Rule 2.
        require(!own || kinds.equals(Set.of(LocationKind.INLAND)), "kinds");
        require(TimeZones.find(timeZone).isPresent(), "timeZone");
        return result;
    }

    private static void require(boolean right, String field) {
        if (!right) {
            throw Problem.field(field, FieldError.INVALID);
        }
    }

    private LocationResponse save(Location location) {
        // Flushed here so that the answer carries the new version and a refusal by the database surfaces.
        return mapper.toResponse(locations.saveAndFlush(location));
    }

    private Location existing(long id) {
        return locations.findById(id).orElseThrow(() -> Problem.notFound("location", id));
    }
}
