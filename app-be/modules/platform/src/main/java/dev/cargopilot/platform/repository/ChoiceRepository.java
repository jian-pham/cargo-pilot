package dev.cargopilot.platform.repository;

import dev.cargopilot.platform.entity.Choice;
import jakarta.persistence.LockModeType;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;

public interface ChoiceRepository extends JpaRepository<Choice, Long> {
    @Query("select c from Choice c where c.listCode in :lists order by c.sortOrder, c.code")
    List<Choice> findInOrder(Collection<String> lists);

    /** Whoever changes a list asks for this first. It waits for records that are just being saved with one of these, and for other administrators. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select c from Choice c where c.listCode = :list order by c.id")
    List<Choice> lock(String list);

    /** Shared, so that many records can be saved with it at once, and nobody deletes it meanwhile. */
    @Lock(LockModeType.PESSIMISTIC_READ)
    Optional<Choice> findByListCodeAndCodeAndActiveTrue(String listCode, String code);
}
