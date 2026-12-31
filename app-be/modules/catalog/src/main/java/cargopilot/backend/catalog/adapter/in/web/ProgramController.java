package cargopilot.backend.catalog.adapter.in.web;

import cargopilot.backend.catalog.application.dto.program.ButtonsChange;
import cargopilot.backend.catalog.application.dto.program.NewProgram;
import cargopilot.backend.catalog.application.dto.program.ProgramButtonsResponse;
import cargopilot.backend.catalog.application.dto.program.ProgramChange;
import cargopilot.backend.catalog.application.dto.program.ProgramChanges;
import cargopilot.backend.catalog.application.dto.program.SystemProgramResponse;
import cargopilot.backend.catalog.application.port.in.ProgramButtonService;
import cargopilot.backend.catalog.application.port.in.ProgramService;
import cargopilot.backend.common.repeat.Once;
import cargopilot.backend.common.web.Envelope;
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
    private final ProgramButtonService buttons;

    ProgramController(ProgramService programs, ProgramButtonService buttons) {
        this.programs = programs;
        this.buttons = buttons;
    }

    @GetMapping
    public Envelope<List<SystemProgramResponse>> list() {
        return Envelope.of(programs.list());
    }

    @PostMapping
    @Once
    @ResponseStatus(HttpStatus.CREATED)
    public Envelope<SystemProgramResponse> add(@Valid @RequestBody NewProgram body) {
        return Envelope.of(programs.add(body));
    }

    @PostMapping("/changes")
    @Once
    public Envelope<List<SystemProgramResponse>> save(@Valid @RequestBody ProgramChanges body) {
        return Envelope.of(programs.save(body));
    }

    @DeleteMapping("/{code}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable String code) {
        programs.delete(code);
    }

    @GetMapping("/{code}/buttons")
    public Envelope<ProgramButtonsResponse> buttons(@PathVariable String code) {
        return Envelope.of(buttons.buttons(code));
    }

    @PutMapping("/{code}/buttons")
    public Envelope<ProgramButtonsResponse> changeButtons(@PathVariable String code, @Valid @RequestBody ButtonsChange body) {
        return Envelope.of(buttons.change(code, body));
    }

    @PutMapping("/{code}")
    public Envelope<SystemProgramResponse> change(@PathVariable String code, @Valid @RequestBody ProgramChange body) {
        return Envelope.of(programs.change(code, body));
    }
}
