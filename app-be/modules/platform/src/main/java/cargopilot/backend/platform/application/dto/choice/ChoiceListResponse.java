package cargopilot.backend.platform.application.dto.choice;

import cargopilot.backend.platform.domain.model.ChoiceListKind;
import java.util.List;

/** @param screens the names of those that use it, as in the menu of the company */
public record ChoiceListResponse(String code, String name, ChoiceListKind kind, List<String> screens) {}
