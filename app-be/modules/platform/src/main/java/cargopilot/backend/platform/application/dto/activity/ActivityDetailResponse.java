package cargopilot.backend.platform.application.dto.activity;

import cargopilot.backend.common.history.ActivityResponse;
import cargopilot.backend.common.history.ChangeResponse;
import java.util.List;

/** One action, and what it changed. */
public record ActivityDetailResponse(ActivityResponse activity, List<ChangeResponse> changes) {}
