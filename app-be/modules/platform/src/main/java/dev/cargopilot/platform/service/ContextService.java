package dev.cargopilot.platform.service;

import dev.cargopilot.common.web.RequestContext;
import dev.cargopilot.platform.dto.ContextResponse;

public interface ContextService {
    /** Who the caller is and which screens they see, named in their language. */
    ContextResponse contextOf(RequestContext caller);
}
