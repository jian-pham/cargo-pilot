package dev.cargopilot.master.repository;

import dev.cargopilot.master.entity.TradePartner;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface TradePartnerRepository extends JpaRepository<TradePartner, Long> {
    /** {@code pattern} comes from PageQuery.like(), which escapes with a backslash. */
    @Query("select p from TradePartner p where p.code ilike :pattern escape '\\' or p.name ilike :pattern escape '\\'")
    Page<TradePartner> search(String pattern, Pageable page);
}
