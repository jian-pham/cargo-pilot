package cargopilot.backend.platform.application.port.in;

import cargopilot.backend.common.logic.LogicOptionView;
import cargopilot.backend.common.web.RequestContext;
import cargopilot.backend.platform.application.dto.option.OptionChange;
import cargopilot.backend.platform.application.dto.option.OptionSubjectResponse;
import java.util.List;
import java.util.Map;

/** What the administrator of a company sets for everybody in it. */
public interface OptionService {
    /** By subject. A screen outside the package of the company is not in it. */
    List<OptionSubjectResponse> list(RequestContext caller);

    /** The logic options that reach a program which the company has. */
    List<LogicOptionView> logic(RequestContext caller);

    /** The choice of every option that counts for the company, by its name. */
    Map<String, String> choices(String program, RequestContext caller);

    /**
     * Who saves last wins: it is one value that stands on the page, and the history has both.
     *
     * @param place block:list, or the code of a screen
     */
    void set(String place, String name, OptionChange body, RequestContext caller);

    /** The place follows the one before it again. */
    void reset(String place, String name, RequestContext caller);
}
