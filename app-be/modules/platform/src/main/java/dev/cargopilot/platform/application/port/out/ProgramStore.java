package dev.cargopilot.platform.application.port.out;

import dev.cargopilot.common.persistence.RecordStore;
import dev.cargopilot.platform.domain.model.Program;
import java.util.Collection;
import java.util.List;

public interface ProgramStore extends RecordStore<Program, Long> {
    boolean existsByCode(String code);

    /**
     * The screens that these permissions open, in the order of the product.
     *
     * @param unbuilt also those that are not built, which have no permission
     */
    List<Program> findMenu(Collection<String> permissions, boolean unbuilt);
}
