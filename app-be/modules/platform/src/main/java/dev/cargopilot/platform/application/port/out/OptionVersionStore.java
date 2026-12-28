package dev.cargopilot.platform.application.port.out;

import dev.cargopilot.common.persistence.RecordStore;
import dev.cargopilot.platform.domain.model.OptionVersion;

public interface OptionVersionStore extends RecordStore<OptionVersion, Long> {
    OptionVersion current();

    /** Whoever changes an option asks for this first, so that changes come one after the other. */
    OptionVersion lock();
}
