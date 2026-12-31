package cargopilot.backend.master.application.port.in;

import cargopilot.backend.common.history.ChangeResponse;
import cargopilot.backend.common.paging.PageQuery;
import cargopilot.backend.common.paging.PageResult;
import cargopilot.backend.master.application.dto.PartnerFilter;
import cargopilot.backend.master.application.dto.PartnerRequest;
import cargopilot.backend.master.application.dto.PartnerResponse;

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
