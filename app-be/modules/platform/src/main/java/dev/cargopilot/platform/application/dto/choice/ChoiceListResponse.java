package dev.cargopilot.platform.application.dto.choice;

import dev.cargopilot.platform.domain.model.ChoiceListKind;
import java.util.List;

/** @param screens the names of those that use it, as in the menu of the company */
public record ChoiceListResponse(String code, String name, ChoiceListKind kind, List<String> screens) {}
