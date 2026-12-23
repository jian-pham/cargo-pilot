package dev.cargopilot.catalog.mapper;

import dev.cargopilot.catalog.dto.PackageResponse;
import dev.cargopilot.catalog.dto.SoldProgramResponse;
import dev.cargopilot.catalog.entity.Program;
import dev.cargopilot.catalog.entity.SubscriptionPackage;
import java.util.List;
import java.util.Set;
import org.mapstruct.Mapper;

@Mapper
public interface PackageMapper {
    PackageResponse toResponse(SubscriptionPackage subscribed, long tenants);

    SoldProgramResponse toResponse(Program program);

    /** In one order, so that two answers can be compared. */
    default List<String> toCodes(Set<Program> programs) {
        return programs.stream().map(Program::getCode).sorted().toList();
    }
}
