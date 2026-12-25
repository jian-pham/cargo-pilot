package dev.cargopilot.catalog.controller;

import dev.cargopilot.catalog.dto.NewProgram;
import dev.cargopilot.catalog.dto.ProgramChange;
import dev.cargopilot.catalog.dto.ProgramChanges;
import dev.cargopilot.catalog.dto.SystemProgramResponse;
import dev.cargopilot.catalog.service.ProgramService;
import dev.cargopilot.common.web.Envelope;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/system/programs")
class ProgramController {
    private final ProgramService programs;

    ProgramController(ProgramService programs) {
        this.programs = programs;
    }

    @GetMapping
    public Envelope<List<SystemProgramResponse>> list() {
        return Envelope.of(programs.list());
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Envelope<SystemProgramResponse> add(@Valid @RequestBody NewProgram body) {
        return Envelope.of(programs.add(body));
    }

    @PostMapping("/changes")
    public Envelope<List<SystemProgramResponse>> save(@Valid @RequestBody ProgramChanges body) {
        return Envelope.of(programs.save(body));
    }

    @DeleteMapping("/{code}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable String code) {
        programs.delete(code);
    }

    @PutMapping("/{code}")
    public Envelope<SystemProgramResponse> change(@PathVariable String code, @Valid @RequestBody ProgramChange body) {
        return Envelope.of(programs.change(code, body));
    }
}
