package dev.cargopilot.platform.mapper;

import dev.cargopilot.platform.dto.OfficeDetailResponse;
import dev.cargopilot.platform.entity.Office;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;

@Mapper
public interface OfficeMapper {
    @Mapping(target = "timeZone", expression = "java(office.getTimeZone().getId())")
    OfficeDetailResponse toDetail(Office office, long activeUsers);
}
