package dev.cargopilot.platform.mapper;

import dev.cargopilot.platform.dto.ChoiceResponse;
import dev.cargopilot.platform.entity.Choice;
import org.mapstruct.Mapper;

@Mapper
public interface ChoiceMapper {
    ChoiceResponse toResponse(Choice choice);
}
