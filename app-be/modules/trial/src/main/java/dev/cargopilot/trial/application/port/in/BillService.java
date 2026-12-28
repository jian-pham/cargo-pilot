package dev.cargopilot.trial.application.port.in;

import dev.cargopilot.common.history.ChangeResponse;
import dev.cargopilot.common.paging.PageQuery;
import dev.cargopilot.common.paging.PageResult;
import dev.cargopilot.trial.application.dto.BillRequest;
import dev.cargopilot.trial.application.dto.BillResponse;
import dev.cargopilot.trial.application.dto.BillStart;
import dev.cargopilot.trial.application.dto.CustomerChoice;

public interface BillService {
    PageResult<BillResponse> list(PageQuery query);

    BillStart start();

    /** Active trade partners. Whoever makes a bill needs no right to the screen of partners. */
    PageResult<CustomerChoice> customers(PageQuery query);

    BillResponse get(long id);

    /** What changed on it, newest first. */
    PageResult<ChangeResponse> history(long id, PageQuery query);

    BillResponse create(BillRequest body);

    /** Refused when {@code body.version()} is no longer the version of the record. */
    BillResponse update(long id, BillRequest body);
}
