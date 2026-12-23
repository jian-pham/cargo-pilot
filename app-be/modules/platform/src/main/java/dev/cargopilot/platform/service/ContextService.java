package dev.cargopilot.platform.service;

import dev.cargopilot.common.web.RequestContext;
import dev.cargopilot.platform.dto.ContextResponse;
import dev.cargopilot.platform.dto.ProgramResponse;
import dev.cargopilot.platform.repository.ProgramRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
public class ContextService {
    private final ProgramRepository programs;

    ContextService(ProgramRepository programs) {
        this.programs = programs;
    }

    public ContextResponse contextOf(RequestContext caller) {
        var screens = programs.findByPermissionInOrderBySortOrder(caller.permissions()).stream()
                .map(p -> new ProgramResponse(p.getCode(), p.getPath(), p.nameIn(caller.locale()))).toList();
        return new ContextResponse(caller.tenant(), caller.loginId(), caller.displayName(), caller.permissions(), screens);
    }
}
