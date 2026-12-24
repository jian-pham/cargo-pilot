package dev.cargopilot.platform.repository;

import dev.cargopilot.platform.entity.OptionVersion;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;

public interface OptionVersionRepository extends JpaRepository<OptionVersion, Long> {
    @Query("select v from OptionVersion v")
    OptionVersion current();

    /** Whoever changes an option asks for this first, so that changes come one after the other. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select v from OptionVersion v")
    OptionVersion lock();
}
