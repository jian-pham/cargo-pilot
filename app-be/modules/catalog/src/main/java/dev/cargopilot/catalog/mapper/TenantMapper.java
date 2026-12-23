package dev.cargopilot.catalog.mapper;

import dev.cargopilot.catalog.dto.TenantStatus;
import dev.cargopilot.catalog.entity.Tenant;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;

@Mapper
public interface TenantMapper {
    @Mapping(target = "reason", source = "stateReason")
    TenantStatus toStatus(Tenant tenant);
}
