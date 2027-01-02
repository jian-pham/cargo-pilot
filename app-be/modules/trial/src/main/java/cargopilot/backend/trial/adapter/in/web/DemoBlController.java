package cargopilot.backend.trial.adapter.in.web;

import cargopilot.backend.common.logic.LogicOptionView;
import cargopilot.backend.common.paging.PageQuery;
import cargopilot.backend.common.repeat.Once;
import cargopilot.backend.common.web.Envelope;
import cargopilot.backend.common.web.RequestContext;
import cargopilot.backend.trial.application.dto.DemoBlChargeChoice;
import cargopilot.backend.trial.application.dto.DemoBlRequest;
import cargopilot.backend.trial.application.dto.DemoBlResponse;
import cargopilot.backend.trial.application.port.in.DemoBlService;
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
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** HTTP only: paths and validation. Who may call is in access-rules/trial.yml. */
@RestController
@RequestMapping("/api/demo-bls")
class DemoBlController {
    private final DemoBlService bls;

    DemoBlController(DemoBlService bls) {
        this.bls = bls;
    }

    @GetMapping
    public Envelope<List<DemoBlResponse>> list(@Valid PageQuery query) {
        return Envelope.page(bls.list(query));
    }

    @GetMapping("/options")
    public Envelope<List<LogicOptionView>> options(RequestContext caller) {
        return Envelope.of(bls.options(caller.locale()));
    }

    @GetMapping("/charges")
    public Envelope<List<DemoBlChargeChoice>> charges(RequestContext caller) {
        return Envelope.of(bls.charges(caller.locale()));
    }

    @GetMapping("/{id}")
    public Envelope<DemoBlResponse> get(@PathVariable long id) {
        return Envelope.of(bls.get(id));
    }

    @PostMapping
    @Once
    @ResponseStatus(HttpStatus.CREATED)
    public Envelope<DemoBlResponse> create(@Valid @RequestBody DemoBlRequest body) {
        return Envelope.of(bls.create(body));
    }

    @PutMapping("/{id}")
    public Envelope<DemoBlResponse> update(@PathVariable long id, @Valid @RequestBody DemoBlRequest body) {
        return Envelope.of(bls.update(id, body));
    }

    /** @param version that the user saw */
    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable long id, @RequestParam int version) {
        bls.delete(id, version);
    }
}
