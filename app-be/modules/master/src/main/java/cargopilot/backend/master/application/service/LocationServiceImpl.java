package cargopilot.backend.master.application.service;

import cargopilot.backend.common.history.ChangeResponse;
import cargopilot.backend.common.history.History;
import cargopilot.backend.common.i18n.Countries;
import cargopilot.backend.common.paging.PageQuery;
import cargopilot.backend.common.paging.PageResult;
import cargopilot.backend.common.saving.RecordGate;
import cargopilot.backend.common.settings.CompanySettings;
import cargopilot.backend.common.web.RequestContext;
import cargopilot.backend.master.api.LocationLookup;
import cargopilot.backend.master.api.LocationRef;
import cargopilot.backend.master.application.dto.LocationChange;
import cargopilot.backend.master.application.dto.LocationFilter;
import cargopilot.backend.master.application.dto.LocationResponse;
import cargopilot.backend.master.application.dto.NewLocation;
import cargopilot.backend.master.application.mapper.LocationMapper;
import cargopilot.backend.master.application.port.in.LocationService;
import cargopilot.backend.master.application.port.out.LocationStore;
import cargopilot.backend.master.domain.model.Location;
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
    private final RecordGate gate;
    private final LocationSave steps;

    LocationServiceImpl(LocationStore locations, LocationMapper mapper, History history, CompanySettings settings, RecordGate gate, LocationSave steps) {
        this.locations = locations;
        this.mapper = mapper;
        this.history = history;
        this.settings = settings;
        this.gate = gate;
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
        return mapper.toResponse(gate.create(steps, body));
    }

    @Override
    @Transactional
    public LocationResponse update(long id, LocationChange body) {
        return mapper.toResponse(gate.update(steps, id, body.version(), body));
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
