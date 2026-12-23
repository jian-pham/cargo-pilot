package dev.cargopilot.platform.service.impl;

import dev.cargopilot.common.web.RequestContext;
import dev.cargopilot.platform.dto.ContextResponse;
import dev.cargopilot.platform.mapper.ContextMapper;
import dev.cargopilot.platform.repository.OfficeRepository;
import dev.cargopilot.platform.repository.ProgramRepository;
import dev.cargopilot.platform.service.ContextService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
class ContextServiceImpl implements ContextService {
    private final ProgramRepository programs;
    private final OfficeRepository offices;
    private final ContextMapper mapper;

    ContextServiceImpl(ProgramRepository programs, OfficeRepository offices, ContextMapper mapper) {
        this.programs = programs;
        this.offices = offices;
        this.mapper = mapper;
    }

    @Override
    public ContextResponse contextOf(RequestContext caller) {
        var office = offices.findByCode(caller.office()).orElseThrow();
        return mapper.toResponse(caller, office, programs.findByPermissionInOrderBySortOrder(caller.permissions()), caller.locale());
    }
}
