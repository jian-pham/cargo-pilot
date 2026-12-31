package cargopilot.backend.trial.application.port.out;

import cargopilot.backend.common.persistence.RecordStore;
import cargopilot.backend.trial.domain.model.Bill;
import java.math.BigDecimal;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

public interface BillStore extends RecordStore<Bill, Long> {
    /** {@code pattern} comes from PageQuery.like(). */
    Page<Bill> search(String pattern, Pageable page);

    /** @param without a bill that is not counted, or 0 */
    BigDecimal owedBy(long customer, long without);
}
