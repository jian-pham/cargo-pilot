package dev.cargopilot.master.application.service;

import dev.cargopilot.common.history.ChangeResponse;
import dev.cargopilot.common.history.History;
import dev.cargopilot.common.i18n.Countries;
import dev.cargopilot.common.paging.PageQuery;
import dev.cargopilot.common.paging.PageResult;
import dev.cargopilot.common.saving.Saves;
import dev.cargopilot.common.settings.CompanySettings;
import dev.cargopilot.common.web.RequestContext;
import dev.cargopilot.master.api.LocationLookup;
import dev.cargopilot.master.api.LocationRef;
import dev.cargopilot.master.application.dto.LocationChange;
import dev.cargopilot.master.application.dto.LocationFilter;
import dev.cargopilot.master.application.dto.LocationResponse;
import dev.cargopilot.master.application.dto.NewLocation;
import dev.cargopilot.master.application.mapper.LocationMapper;
import dev.cargopilot.master.application.port.in.LocationService;
import dev.cargopilot.master.application.port.out.LocationStore;
import dev.cargopilot.master.domain.model.Location;
import java.util.Collection;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
class LocationServiceImpl implements LocationService, LocationLookup {
    private static final Sort BY_CODE = Sort.by("code");

    private final LocationStore locations;
    private final LocationMapper mapper;
    private final History history;
    private final CompanySettings settings;
    private final Saves saves;
    private final LocationSave steps;

    LocationServiceImpl(LocationStore locations, LocationMapper mapper, History history, CompanySettings settings, Saves saves, LocationSave steps) {
        this.locations = locations;
        this.mapper = mapper;
        this.history = history;
        this.settings = settings;
        this.saves = saves;
        this.steps = steps;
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
        return mapper.toResponse(saves.create(steps, body));
    }

    @Override
    @Transactional
    public LocationResponse update(long id, LocationChange body) {
        return mapper.toResponse(saves.change(steps, id, body.version(), body));
    }

    @Override
    public Optional<LocationRef> find(long id) {
        return locations.findById(id).map(mapper::toRef);
    }

    @Override
    public Map<Long, LocationRef> findAll(Collection<Long> ids) {
        return locations.findAllById(ids).stream().map(mapper::toRef).collect(Collectors.toMap(LocationRef::id, Function.identity()));
    }

    private Location existing(long id) {
        return steps.find(id);
    }
}
