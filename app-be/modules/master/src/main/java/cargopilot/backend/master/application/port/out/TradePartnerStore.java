package cargopilot.backend.master.application.port.out;

import cargopilot.backend.common.persistence.RecordStore;
import cargopilot.backend.master.domain.model.TradePartner;
import java.util.Collection;
import java.util.Set;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

public interface TradePartnerStore extends RecordStore<TradePartner, Long> {
    /**
     * {@code pattern} comes from PageQuery.like(), which escapes with a backslash.
     *
     * @param group the code of one, or empty for all
     */
    Page<TradePartner> search(String pattern, String group, Pageable page);

    Page<TradePartner> searchActive(String pattern, Pageable page);

    Set<String> findUsedGroups(Collection<String> groups);
}
