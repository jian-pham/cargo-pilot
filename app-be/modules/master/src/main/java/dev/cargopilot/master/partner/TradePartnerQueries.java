package dev.cargopilot.master.partner;

import dev.cargopilot.common.web.PageQuery;
import dev.cargopilot.master.api.PartnerRef;
import java.util.Collection;
import java.util.List;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

/** Reads that need no entity. Writes go through {@link TradePartnerRepository}. */
@Repository
class TradePartnerQueries {
    private static final String MATCHING = " from master.trade_partner where code ilike :q or name ilike :q";

    private final JdbcClient jdbc;

    TradePartnerQueries(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    List<PartnerResponse> page(PageQuery query) {
        return jdbc.sql("select id, code, name, tax_id, address, email, active, version" + MATCHING + " order by code limit :size offset :offset")
                .param("q", query.like()).param("size", query.size()).param("offset", query.offset())
                .query(PartnerResponse.class).list();
    }

    long count(PageQuery query) {
        return jdbc.sql("select count(*)" + MATCHING).param("q", query.like()).query(Long.class).single();
    }

    List<PartnerRef> refs(Collection<Long> ids) {
        // "in ()" is not valid SQL.
        return ids.isEmpty() ? List.of() : jdbc.sql("select id, code, name, active from master.trade_partner where id in (:ids)")
                .param("ids", ids).query(PartnerRef.class).list();
    }
}
