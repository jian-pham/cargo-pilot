package dev.cargopilot.platform.application.mapper;

import dev.cargopilot.platform.application.dto.choice.ChoiceResponse;
import dev.cargopilot.platform.domain.model.Choice;
import org.mapstruct.Mapper;

@Mapper
public interface ChoiceMapper {
    ChoiceResponse toResponse(Choice choice);
}
