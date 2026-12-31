package cargopilot.backend.platform.application.dto.choice;

import java.util.Map;

public record ChoiceResponse(Long id, String code, String name, Map<String, String> names, int sortOrder, boolean active, boolean product, String remark,
        int version) {}
