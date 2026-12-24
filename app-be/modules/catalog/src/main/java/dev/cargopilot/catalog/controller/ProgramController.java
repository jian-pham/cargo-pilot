package dev.cargopilot.catalog.controller;

import dev.cargopilot.catalog.dto.ProgramChange;
import dev.cargopilot.catalog.dto.SystemProgramResponse;
import dev.cargopilot.catalog.service.ProgramService;
import dev.cargopilot.common.web.Envelope;
import dev.cargopilot.common.web.RequestContext;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/system/programs")
class ProgramController {
    private final ProgramService programs;

    ProgramController(ProgramService programs) {
        this.programs = programs;
    }

    @GetMapping
    public Envelope<List<SystemProgramResponse>> list(RequestContext caller) {
        return Envelope.of(programs.list(caller.locale()));
    }

    @PutMapping("/{code}")
    public Envelope<SystemProgramResponse> change(@PathVariable String code, @Valid @RequestBody ProgramChange body, RequestContext caller) {
        return Envelope.of(programs.change(code, body, caller.locale()));
    }
}
