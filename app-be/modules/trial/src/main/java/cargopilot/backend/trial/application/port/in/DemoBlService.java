package cargopilot.backend.trial.application.port.in;

import cargopilot.backend.common.logic.LogicOptionView;
import cargopilot.backend.common.paging.PageQuery;
import cargopilot.backend.common.paging.PageResult;
import cargopilot.backend.trial.application.dto.DemoBlChargeChoice;
import cargopilot.backend.trial.application.dto.DemoBlRequest;
import cargopilot.backend.trial.application.dto.DemoBlResponse;
import java.util.List;
import java.util.Locale;

public interface DemoBlService {
    PageResult<DemoBlResponse> list(PageQuery query);

    DemoBlResponse get(long id);

    DemoBlResponse create(DemoBlRequest body);

    DemoBlResponse update(long id, DemoBlRequest body);

    void delete(long id, int version);

    /** The options of this screen with what the company chose, to try others. */
    List<LogicOptionView> options(Locale locale);

    /** What can be charged, and what choosing it fills in. */
    List<DemoBlChargeChoice> charges(Locale locale);
}
