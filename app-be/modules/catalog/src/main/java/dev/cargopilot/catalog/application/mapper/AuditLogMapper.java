package dev.cargopilot.catalog.application.mapper;

import dev.cargopilot.catalog.application.dto.audit.LogLine;
import dev.cargopilot.catalog.domain.model.AuditLog;
import dev.cargopilot.common.time.TimeMapper;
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
