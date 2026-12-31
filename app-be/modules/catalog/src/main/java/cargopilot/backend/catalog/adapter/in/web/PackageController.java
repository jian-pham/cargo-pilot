package cargopilot.backend.catalog.adapter.in.web;

import cargopilot.backend.catalog.application.dto.subscription.NewPackage;
import cargopilot.backend.catalog.application.dto.subscription.PackageChange;
import cargopilot.backend.catalog.application.dto.subscription.PackageChanges;
import cargopilot.backend.catalog.application.dto.subscription.PackageResponse;
import cargopilot.backend.catalog.application.port.in.PackageService;
import cargopilot.backend.common.paging.PageQuery;
import cargopilot.backend.common.repeat.Once;
import cargopilot.backend.common.web.Envelope;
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
@RequestMapping("/api/system/packages")
class PackageController {
    private final PackageService packages;

    PackageController(PackageService packages) {
        this.packages = packages;
    }

    @GetMapping
    public Envelope<List<PackageResponse>> list(@Valid PageQuery query) {
        return Envelope.page(packages.list(query));
    }

    @GetMapping("/{id}")
    public Envelope<PackageResponse> get(@PathVariable long id) {
        return Envelope.of(packages.get(id));
    }

    @PostMapping
    @Once
    @ResponseStatus(HttpStatus.CREATED)
    public Envelope<PackageResponse> create(@Valid @RequestBody NewPackage body) {
        return Envelope.of(packages.create(body));
    }

    @PostMapping("/changes")
    @Once
    public Envelope<List<PackageResponse>> save(@Valid @RequestBody PackageChanges body) {
        return Envelope.of(packages.save(body));
    }

    @PutMapping("/{id}")
    public Envelope<PackageResponse> update(@PathVariable long id, @Valid @RequestBody PackageChange body) {
        return Envelope.of(packages.update(id, body));
    }
}
