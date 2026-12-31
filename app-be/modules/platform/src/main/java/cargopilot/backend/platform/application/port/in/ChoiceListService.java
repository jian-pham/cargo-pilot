package cargopilot.backend.platform.application.port.in;

import cargopilot.backend.common.web.RequestContext;
import cargopilot.backend.platform.application.dto.choice.ChoiceChanges;
import cargopilot.backend.platform.application.dto.choice.ChoiceListResponse;
import cargopilot.backend.platform.application.dto.choice.ChoiceResponse;
import java.util.List;

/** What the administrator of a company does with its choice lists. One whose screens the company does not have does not exist for them. */
public interface ChoiceListService {
    /** By name. */
    List<ChoiceListResponse> list(RequestContext caller);

    /** All choices of a list in their order, inactive ones too. */
    List<ChoiceResponse> choices(String list, RequestContext caller);

    /** Everything or nothing. Answers the saved choices, the added ones first. */
    List<ChoiceResponse> save(String list, ChoiceChanges body, RequestContext caller);
}
