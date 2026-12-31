package cargopilot.backend.master.adapter.out.persistence;

import cargopilot.backend.master.application.port.out.TradePartnerStore;
import cargopilot.backend.master.domain.model.TradePartner;
import java.util.Collection;
import java.util.Set;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

interface TradePartnerRepository extends JpaRepository<TradePartner, Long>, TradePartnerStore {
    @Override
    @Query("""
            select p from TradePartner p
            where (p.code ilike :pattern escape '\\' or p.name ilike :pattern escape '\\') and (:group = '' or p.partnerGroup = :group)""")
    Page<TradePartner> search(String pattern, String group, Pageable page);

    @Override
    @Query("select p from TradePartner p where p.active and (p.code ilike :pattern escape '\\' or p.name ilike :pattern escape '\\')")
    Page<TradePartner> searchActive(String pattern, Pageable page);

    @Override
    @Query("select distinct p.partnerGroup from TradePartner p where p.partnerGroup in :groups")
    Set<String> findUsedGroups(Collection<String> groups);
}
