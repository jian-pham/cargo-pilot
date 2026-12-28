package dev.cargopilot.platform.application.port.in;

import dev.cargopilot.common.web.RequestContext;
import dev.cargopilot.platform.application.dto.menu.ContextResponse;

public interface ContextService {
    /** Who the caller is and which screens they see, named in their language. */
    ContextResponse contextOf(RequestContext caller);
}
