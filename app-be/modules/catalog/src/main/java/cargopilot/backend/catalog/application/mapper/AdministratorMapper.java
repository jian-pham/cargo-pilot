package cargopilot.backend.catalog.application.mapper;

import cargopilot.backend.catalog.application.dto.administrator.AdministratorResponse;
import cargopilot.backend.catalog.domain.model.SystemAccount;
import org.mapstruct.Mapper;

@Mapper
public interface AdministratorMapper {
    AdministratorResponse toResponse(SystemAccount account);
}
