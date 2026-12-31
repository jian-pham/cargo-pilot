package cargopilot.backend.platform.application.port.out;

import cargopilot.backend.common.persistence.RecordStore;
import cargopilot.backend.platform.domain.model.Choice;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface ChoiceStore extends RecordStore<Choice, Long> {
    List<Choice> findInOrder(Collection<String> lists);

    /** Whoever changes a list asks for this first. It waits for records that are just being saved with one of these, and for other administrators. */
    List<Choice> lock(String list);

    /** Shared, so that many records can be saved with it at once, and nobody deletes it meanwhile. */
    Optional<Choice> findByListCodeAndCodeAndActiveTrue(String listCode, String code);
}
