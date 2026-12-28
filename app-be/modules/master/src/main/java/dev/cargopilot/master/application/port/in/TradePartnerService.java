package dev.cargopilot.master.application.port.in;

import dev.cargopilot.common.history.ChangeResponse;
import dev.cargopilot.common.paging.PageQuery;
import dev.cargopilot.common.paging.PageResult;
import dev.cargopilot.master.application.dto.PartnerFilter;
import dev.cargopilot.master.application.dto.PartnerRequest;
import dev.cargopilot.master.application.dto.PartnerResponse;

/** What the screens may do with trade partners. Other modules use PartnerLookup instead. */
public interface TradePartnerService {
    PageResult<PartnerResponse> list(PageQuery query, PartnerFilter filter);

    PartnerResponse get(long id);

    /** What changed on it, newest first. */
    PageResult<ChangeResponse> history(long id, PageQuery query);

    PartnerResponse create(PartnerRequest body);

    /** Refused when {@code body.version()} is no longer the version of the record. */
    PartnerResponse update(long id, PartnerRequest body);
}
