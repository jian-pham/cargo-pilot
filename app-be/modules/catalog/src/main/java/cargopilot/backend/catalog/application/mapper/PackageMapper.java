package cargopilot.backend.catalog.application.mapper;

import cargopilot.backend.catalog.application.dto.subscription.PackageResponse;
import cargopilot.backend.catalog.domain.model.Program;
import cargopilot.backend.catalog.domain.model.SubscriptionPackage;
import java.util.List;
import java.util.Set;
import org.mapstruct.Mapper;

@Mapper
public interface PackageMapper {
    PackageResponse toResponse(SubscriptionPackage subscribed, long tenants);

    /** In one order, so that two answers can be compared. */
    default List<String> toCodes(Set<Program> programs) {
        return programs.stream().map(Program::getCode).sorted().toList();
    }
}
