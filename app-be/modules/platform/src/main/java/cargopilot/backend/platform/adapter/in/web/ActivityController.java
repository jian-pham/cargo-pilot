package cargopilot.backend.platform.adapter.in.web;

import cargopilot.backend.common.history.ActivityResponse;
import cargopilot.backend.common.paging.PageQuery;
import cargopilot.backend.common.web.Envelope;
import cargopilot.backend.common.web.RequestContext;
import cargopilot.backend.platform.application.dto.activity.ActivityDetailResponse;
import cargopilot.backend.platform.application.dto.activity.ActivityFilter;
import cargopilot.backend.platform.application.port.in.ActivityService;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** What the users of the company did. */
@RestController
@RequestMapping("/api/activities")
class ActivityController {
    private final ActivityService activities;

    ActivityController(ActivityService activities) {
        this.activities = activities;
    }

    @GetMapping
    Envelope<List<ActivityResponse>> list(@Valid ActivityFilter filter, @Valid PageQuery query, RequestContext caller) {
        return Envelope.page(activities.list(filter, query, caller.zone()));
    }

    @GetMapping("/{id}")
    Envelope<ActivityDetailResponse> get(@PathVariable long id) {
        return Envelope.of(activities.get(id));
    }
}
