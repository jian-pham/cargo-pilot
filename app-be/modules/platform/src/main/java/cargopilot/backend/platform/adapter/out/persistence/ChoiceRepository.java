package cargopilot.backend.platform.adapter.out.persistence;

import cargopilot.backend.platform.application.port.out.ChoiceStore;
import cargopilot.backend.platform.domain.model.Choice;
import jakarta.persistence.LockModeType;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;

interface ChoiceRepository extends JpaRepository<Choice, Long>, ChoiceStore {
    @Override
    @Query("select c from Choice c where c.listCode in :lists order by c.sortOrder, c.code")
    List<Choice> findInOrder(Collection<String> lists);

    @Override
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select c from Choice c where c.listCode = :list order by c.id")
    List<Choice> lock(String list);

    @Override
    @Lock(LockModeType.PESSIMISTIC_READ)
    Optional<Choice> findByListCodeAndCodeAndActiveTrue(String listCode, String code);
}
