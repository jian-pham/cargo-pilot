package cargopilot.backend.platform.application.mapper;

import cargopilot.backend.platform.application.dto.choice.ChoiceResponse;
import cargopilot.backend.platform.domain.model.Choice;
import org.mapstruct.Mapper;

@Mapper
public interface ChoiceMapper {
    ChoiceResponse toResponse(Choice choice);
}
