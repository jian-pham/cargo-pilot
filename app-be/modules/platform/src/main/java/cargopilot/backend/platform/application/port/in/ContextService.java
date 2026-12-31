package cargopilot.backend.platform.application.port.in;

import cargopilot.backend.common.web.RequestContext;
import cargopilot.backend.platform.application.dto.menu.ContextResponse;

public interface ContextService {
    /** Who the caller is and which screens they see, named in their language. */
    ContextResponse contextOf(RequestContext caller);
}
