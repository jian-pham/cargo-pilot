package cargopilot.backend.platform.application.mapper;

import cargopilot.backend.platform.application.dto.office.OfficeDetailResponse;
import cargopilot.backend.platform.domain.model.Office;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;

@Mapper
public interface OfficeMapper {
    @Mapping(target = "timeZone", expression = "java(office.getTimeZone().getId())")
    OfficeDetailResponse toDetail(Office office, long activeUsers);
}
