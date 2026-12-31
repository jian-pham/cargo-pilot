package cargopilot.backend.trial.adapter.out.persistence;

import cargopilot.backend.trial.application.port.out.BillStore;
import cargopilot.backend.trial.domain.model.Bill;
import java.math.BigDecimal;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

interface BillRepository extends JpaRepository<Bill, Long>, BillStore {
    @Override
    @Query("select b from Bill b where b.number ilike :pattern escape '\\'")
    Page<Bill> search(String pattern, Pageable page);

    @Override
    @Query("select coalesce(sum(b.localTotal), 0) from Bill b where b.customerId = :customer and b.id <> :without")
    BigDecimal owedBy(long customer, long without);
}
