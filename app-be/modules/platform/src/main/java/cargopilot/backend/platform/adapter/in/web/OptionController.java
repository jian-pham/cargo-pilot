package cargopilot.backend.platform.adapter.in.web;

import cargopilot.backend.common.logic.LogicOptionView;
import cargopilot.backend.common.web.Envelope;
import cargopilot.backend.common.web.RequestContext;
import cargopilot.backend.platform.application.dto.option.BackupDetailResponse;
import cargopilot.backend.platform.application.dto.option.BackupResponse;
import cargopilot.backend.platform.application.dto.option.BackupRestore;
import cargopilot.backend.platform.application.dto.option.OptionChange;
import cargopilot.backend.platform.application.dto.option.OptionDifferences;
import cargopilot.backend.platform.application.dto.option.OptionFile;
import cargopilot.backend.platform.application.dto.option.OptionFileChange;
import cargopilot.backend.platform.application.dto.option.OptionSubjectResponse;
import cargopilot.backend.platform.application.port.in.OptionFileService;
import cargopilot.backend.platform.application.port.in.OptionService;
import jakarta.validation.Valid;
import java.util.List;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** What a company sets for all its users. What counts on one screen in the end is answered by SettingController. */
@RestController
@RequestMapping("/api/options")
class OptionController {
    private final OptionService options;
    private final OptionFileService files;

    OptionController(OptionService options, OptionFileService files) {
        this.options = options;
        this.files = files;
    }

    @GetMapping
    Envelope<List<OptionSubjectResponse>> list(RequestContext caller) {
        return Envelope.of(options.list(caller));
    }

    /** How the system calculates for this company. To read only: the system administrator sets it (ADR 0036). */
    @GetMapping("/logic")
    Envelope<List<LogicOptionView>> logic(RequestContext caller) {
        return Envelope.of(options.logic(caller));
    }

    /** What counts for this company, by the name of the option, so that the screens can follow it (ADR 0038). For every signed-in user. {@code program} leaves only those that reach it. */
    @GetMapping("/choices")
    Envelope<Map<String, String>> choices(@RequestParam(required = false) String program, RequestContext caller) {
        return Envelope.of(options.choices(program, caller));
    }

    @PutMapping("/{place}/{name}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void set(@PathVariable String place, @PathVariable String name, @Valid @RequestBody OptionChange body, RequestContext caller) {
        options.set(place, name, body, caller);
    }

    @DeleteMapping("/{place}/{name}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void reset(@PathVariable String place, @PathVariable String name, RequestContext caller) {
        options.reset(place, name, caller);
    }

    @GetMapping("/file")
    Envelope<OptionFile> export(RequestContext caller) {
        return Envelope.of(files.export(caller));
    }

    @PostMapping("/file/differences")
    Envelope<OptionDifferences> compare(@Valid @RequestBody OptionFile file, RequestContext caller) {
        return Envelope.of(files.compare(file, caller));
    }

    @PutMapping("/file")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void load(@Valid @RequestBody OptionFileChange body, RequestContext caller) {
        files.load(body.file(), body.version(), caller);
    }

    @GetMapping("/backups")
    Envelope<List<BackupResponse>> backups(RequestContext caller) {
        return Envelope.of(files.backups(caller));
    }

    @GetMapping("/backups/{id}")
    Envelope<BackupDetailResponse> backup(@PathVariable long id, RequestContext caller) {
        return Envelope.of(files.backup(id, caller));
    }

    @PostMapping("/backups/{id}/restore")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void restore(@PathVariable long id, @Valid @RequestBody BackupRestore body, RequestContext caller) {
        files.restore(id, body.version(), caller);
    }
}
