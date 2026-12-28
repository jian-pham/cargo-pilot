package dev.cargopilot.trial.repository;

import dev.cargopilot.trial.entity.Bill;
import java.math.BigDecimal;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface BillRepository extends JpaRepository<Bill, Long> {
    /** {@code pattern} comes from PageQuery.like(). */
    @Query("select b from Bill b where b.number ilike :pattern escape '\\'")
    Page<Bill> search(String pattern, Pageable page);

    /** @param without a bill that is not counted, or 0 */
    @Query("select coalesce(sum(b.localTotal), 0) from Bill b where b.customerId = :customer and b.id <> :without")
    BigDecimal owedBy(long customer, long without);
}
