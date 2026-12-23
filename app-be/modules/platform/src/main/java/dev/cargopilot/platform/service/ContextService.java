package dev.cargopilot.platform.service;

import dev.cargopilot.common.web.RequestContext;
import dev.cargopilot.platform.dto.ContextResponse;
import dev.cargopilot.platform.mapper.ContextMapper;
import dev.cargopilot.platform.repository.ProgramRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
public class ContextService {
    private final ProgramRepository programs;
    private final ContextMapper mapper;

    ContextService(ProgramRepository programs, ContextMapper mapper) {
        this.programs = programs;
        this.mapper = mapper;
    }

    public ContextResponse contextOf(RequestContext caller) {
        return mapper.toResponse(caller, programs.findByPermissionInOrderBySortOrder(caller.permissions()), caller.locale());
    }
}
