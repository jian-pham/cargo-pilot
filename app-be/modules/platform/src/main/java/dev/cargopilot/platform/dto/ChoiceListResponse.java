package dev.cargopilot.platform.dto;

import dev.cargopilot.platform.constant.ChoiceListKind;
import java.util.List;

/** @param screens the names of those that use it, as in the menu of the company */
public record ChoiceListResponse(String code, String name, ChoiceListKind kind, List<String> screens) {}
