package cargopilot.backend.master.adapter.in.web;

import cargopilot.backend.common.history.ChangeResponse;
import cargopilot.backend.common.paging.PageQuery;
import cargopilot.backend.common.repeat.Once;
import cargopilot.backend.common.web.Envelope;
import cargopilot.backend.common.web.RequestContext;
import cargopilot.backend.master.application.dto.LocationChange;
import cargopilot.backend.master.application.dto.LocationFilter;
import cargopilot.backend.master.application.dto.LocationResponse;
import cargopilot.backend.master.application.dto.NewLocation;
import cargopilot.backend.master.application.port.in.LocationService;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/locations")
class LocationController {
    private final LocationService locations;

    LocationController(LocationService locations) {
        this.locations = locations;
    }

    @GetMapping
    public Envelope<List<LocationResponse>> list(@Valid PageQuery query, @Valid LocationFilter filter, RequestContext caller) {
        return Envelope.page(locations.list(query, filter, caller));
    }

    @GetMapping("/{id}")
    public Envelope<LocationResponse> get(@PathVariable long id) {
        return Envelope.of(locations.get(id));
    }

    @GetMapping("/{id}/history")
    public Envelope<List<ChangeResponse>> history(@PathVariable long id, @Valid PageQuery query) {
        return Envelope.page(locations.history(id, query));
    }

    @PostMapping
    @Once
    @ResponseStatus(HttpStatus.CREATED)
    public Envelope<LocationResponse> create(@Valid @RequestBody NewLocation body) {
        return Envelope.of(locations.create(body));
    }

    @PutMapping("/{id}")
    public Envelope<LocationResponse> update(@PathVariable long id, @Valid @RequestBody LocationChange body) {
        return Envelope.of(locations.update(id, body));
    }
}
