package cargopilot.backend.catalog.application.port.out;

import cargopilot.backend.catalog.application.dto.subscription.PackageUses;
import cargopilot.backend.catalog.domain.model.Program;
import cargopilot.backend.common.persistence.RecordStore;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface SoldProgramStore extends RecordStore<Program, Long> {
    List<Program> findAllByOrderByName();

    List<Program> findByCodeInAndSoldTrue(Collection<String> codes);

    Optional<Program> findByCode(String code);

    /** Alone with the rules of the program until the transaction ends. */
    Optional<Program> findForUpdate(String code);

    /** No row for a program that no package has. */
    List<PackageUses> countPackages();
}
