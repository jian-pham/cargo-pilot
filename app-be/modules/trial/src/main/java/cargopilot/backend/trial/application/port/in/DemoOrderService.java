package cargopilot.backend.trial.application.port.in;

import cargopilot.backend.common.logic.LogicOptionView;
import cargopilot.backend.common.paging.PageQuery;
import cargopilot.backend.common.paging.PageResult;
import cargopilot.backend.trial.application.dto.DemoOrderChanges;
import cargopilot.backend.trial.application.dto.DemoOrderRequest;
import cargopilot.backend.trial.application.dto.DemoOrderResponse;
import java.util.List;
import java.util.Locale;

public interface DemoOrderService {
    PageResult<DemoOrderResponse> list(PageQuery query);

    DemoOrderResponse create(DemoOrderRequest body);

    DemoOrderResponse update(long id, DemoOrderRequest body);

    void delete(long id, int version);

    /** From draft to confirmed, when the limit allows it. */
    DemoOrderResponse confirm(long id, int version);

    /** From confirmed to issued: it gets the number of an invoice and cannot be changed any more. */
    DemoOrderResponse issue(long id, int version);

    /** From any state. The order stays, and nothing can be done with it. */
    DemoOrderResponse cancel(long id, int version);

    /** Everything or nothing. */
    List<DemoOrderResponse> save(DemoOrderChanges body);

    /** The options of the demo with what the company chose, to try others. */
    List<LogicOptionView> options(Locale locale);
}
