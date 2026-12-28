package dev.cargopilot.catalog.application.mapper;

import dev.cargopilot.catalog.application.dto.administrator.AdministratorResponse;
import dev.cargopilot.catalog.domain.model.SystemAccount;
import org.mapstruct.Mapper;

@Mapper
public interface AdministratorMapper {
    AdministratorResponse toResponse(SystemAccount account);
}
