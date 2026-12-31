package cargopilot.backend.catalog.application.mapper;

import cargopilot.backend.catalog.application.dto.audit.LogLine;
import cargopilot.backend.catalog.domain.model.AuditLog;
import cargopilot.backend.common.time.TimeMapper;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;

@Mapper(uses = {TimeMapper.class, LogValues.class})
public interface AuditLogMapper {
    @Mapping(target = "at", source = "createdAt")
    @Mapping(target = "by", source = "createdBy")
    @Mapping(target = "before", source = "beforeValue")
    @Mapping(target = "after", source = "afterValue")
    LogLine toLine(AuditLog entry);
}
