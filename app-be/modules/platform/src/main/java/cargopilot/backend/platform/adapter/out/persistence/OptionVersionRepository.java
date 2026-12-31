package cargopilot.backend.platform.adapter.out.persistence;

import cargopilot.backend.platform.application.port.out.OptionVersionStore;
import cargopilot.backend.platform.domain.model.OptionVersion;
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
