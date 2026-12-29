package dev.cargopilot.trial.application.port.in;

import dev.cargopilot.common.logic.LogicOptionView;
import dev.cargopilot.common.paging.PageQuery;
import dev.cargopilot.common.paging.PageResult;
import dev.cargopilot.trial.application.dto.DemoOrderChanges;
import dev.cargopilot.trial.application.dto.DemoOrderRequest;
import dev.cargopilot.trial.application.dto.DemoOrderResponse;
import java.util.List;
import java.util.Locale;

public interface DemoOrderService {
    PageResult<DemoOrderResponse> list(PageQuery query);

    DemoOrderResponse create(DemoOrderRequest body);

    DemoOrderResponse update(long id, DemoOrderRequest body);

    /** Everything or nothing. */
    List<DemoOrderResponse> save(DemoOrderChanges body);

    /** The options of the demo with what the company chose, to try others. */
    List<LogicOptionView> options(Locale locale);
}
