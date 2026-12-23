package dev.cargopilot.catalog.mapper;

import dev.cargopilot.catalog.dto.AdministratorResponse;
import dev.cargopilot.catalog.entity.SystemAccount;
import org.mapstruct.Mapper;

@Mapper
public interface AdministratorMapper {
    AdministratorResponse toResponse(SystemAccount account);
}
