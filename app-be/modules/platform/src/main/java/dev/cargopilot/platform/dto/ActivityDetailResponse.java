package dev.cargopilot.platform.dto;

import dev.cargopilot.common.history.ActivityResponse;
import dev.cargopilot.common.history.ChangeResponse;
import java.util.List;

/** One action, and what it changed. */
public record ActivityDetailResponse(ActivityResponse activity, List<ChangeResponse> changes) {}
