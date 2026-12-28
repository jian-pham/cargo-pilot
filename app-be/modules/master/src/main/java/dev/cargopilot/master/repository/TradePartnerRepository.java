package dev.cargopilot.master.repository;

import dev.cargopilot.master.entity.TradePartner;
import java.util.Collection;
import java.util.Set;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface TradePartnerRepository extends JpaRepository<TradePartner, Long> {
    /**
     * {@code pattern} comes from PageQuery.like(), which escapes with a backslash.
     *
     * @param group the code of one, or empty for all
     */
    @Query("""
            select p from TradePartner p
            where (p.code ilike :pattern escape '\\' or p.name ilike :pattern escape '\\') and (:group = '' or p.partnerGroup = :group)""")
    Page<TradePartner> search(String pattern, String group, Pageable page);

    @Query("select p from TradePartner p where p.active and (p.code ilike :pattern escape '\\' or p.name ilike :pattern escape '\\')")
    Page<TradePartner> searchActive(String pattern, Pageable page);

    @Query("select distinct p.partnerGroup from TradePartner p where p.partnerGroup in :groups")
    Set<String> findUsedGroups(Collection<String> groups);
}
