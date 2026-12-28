package dev.cargopilot.catalog.application.mapper;

import dev.cargopilot.catalog.application.dto.subscription.PackageResponse;
import dev.cargopilot.catalog.domain.model.Program;
import dev.cargopilot.catalog.domain.model.SubscriptionPackage;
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
