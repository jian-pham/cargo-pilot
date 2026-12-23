package dev.cargopilot.catalog.controller;

import dev.cargopilot.catalog.dto.NewPackage;
import dev.cargopilot.catalog.dto.PackageChange;
import dev.cargopilot.catalog.dto.PackageResponse;
import dev.cargopilot.catalog.dto.SoldProgramResponse;
import dev.cargopilot.catalog.service.PackageService;
import dev.cargopilot.common.paging.PageQuery;
import dev.cargopilot.common.web.Envelope;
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
@RequestMapping("/api/system")
class PackageController {
    private final PackageService packages;

    PackageController(PackageService packages) {
        this.packages = packages;
    }

    @GetMapping("/programs")
    public Envelope<List<SoldProgramResponse>> programs() {
        return Envelope.of(packages.programs());
    }

    @GetMapping("/packages")
    public Envelope<List<PackageResponse>> list(@Valid PageQuery query) {
        return Envelope.page(packages.list(query));
    }

    @GetMapping("/packages/{id}")
    public Envelope<PackageResponse> get(@PathVariable long id) {
        return Envelope.of(packages.get(id));
    }

    @PostMapping("/packages")
    @ResponseStatus(HttpStatus.CREATED)
    public Envelope<PackageResponse> create(@Valid @RequestBody NewPackage body) {
        return Envelope.of(packages.create(body));
    }

    @PutMapping("/packages/{id}")
    public Envelope<PackageResponse> update(@PathVariable long id, @Valid @RequestBody PackageChange body) {
        return Envelope.of(packages.update(id, body));
    }
}
