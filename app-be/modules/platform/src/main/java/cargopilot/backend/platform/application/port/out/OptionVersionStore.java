package cargopilot.backend.platform.application.port.out;

import cargopilot.backend.common.persistence.RecordStore;
import cargopilot.backend.platform.domain.model.OptionVersion;

public interface OptionVersionStore extends RecordStore<OptionVersion, Long> {
    OptionVersion current();

    /** Whoever changes an option asks for this first, so that changes come one after the other. */
    OptionVersion lock();
}
