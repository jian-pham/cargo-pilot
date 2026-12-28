package dev.cargopilot.platform.application.mapper;

import dev.cargopilot.platform.application.dto.office.OfficeDetailResponse;
import dev.cargopilot.platform.domain.model.Office;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;

@Mapper
public interface OfficeMapper {
    @Mapping(target = "timeZone", expression = "java(office.getTimeZone().getId())")
    OfficeDetailResponse toDetail(Office office, long activeUsers);
}
