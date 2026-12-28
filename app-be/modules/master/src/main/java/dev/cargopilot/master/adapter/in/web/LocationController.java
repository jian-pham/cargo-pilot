package dev.cargopilot.master.adapter.in.web;

import dev.cargopilot.common.history.ChangeResponse;
import dev.cargopilot.common.paging.PageQuery;
import dev.cargopilot.common.repeat.Once;
import dev.cargopilot.common.web.Envelope;
import dev.cargopilot.common.web.RequestContext;
import dev.cargopilot.master.application.dto.LocationChange;
import dev.cargopilot.master.application.dto.LocationFilter;
import dev.cargopilot.master.application.dto.LocationResponse;
import dev.cargopilot.master.application.dto.NewLocation;
import dev.cargopilot.master.application.port.in.LocationService;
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
