package cargopilot.backend.trial.application.port.in;

import cargopilot.backend.common.history.ChangeResponse;
import cargopilot.backend.common.paging.PageQuery;
import cargopilot.backend.common.paging.PageResult;
import cargopilot.backend.trial.application.dto.BillRequest;
import cargopilot.backend.trial.application.dto.BillResponse;
import cargopilot.backend.trial.application.dto.BillStart;
import cargopilot.backend.trial.application.dto.CustomerChoice;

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
