package dev.cargopilot.platform.adapter.out.persistence;

import dev.cargopilot.platform.application.port.out.OptionVersionStore;
import dev.cargopilot.platform.domain.model.OptionVersion;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;

interface OptionVersionRepository extends JpaRepository<OptionVersion, Long>, OptionVersionStore {
    @Override
    @Query("select v from OptionVersion v")
    OptionVersion current();

    @Override
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select v from OptionVersion v")
    OptionVersion lock();
}
