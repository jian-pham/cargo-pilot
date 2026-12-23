package dev.cargopilot.platform.service.impl;

import dev.cargopilot.common.security.PackageCheck;
import dev.cargopilot.common.tenancy.TenantRegistry;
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
    private final TenantRegistry tenants;
    private final PackageCheck packages;
    private final ContextMapper mapper;

    ContextServiceImpl(ProgramRepository programs, OfficeRepository offices, TenantRegistry tenants, PackageCheck packages, ContextMapper mapper) {
        this.programs = programs;
        this.offices = offices;
        this.tenants = tenants;
        this.packages = packages;
        this.mapper = mapper;
    }

    @Override
    public ContextResponse contextOf(RequestContext caller) {
        var office = offices.findByCode(caller.office()).orElseThrow();
        var menu = programs.findMenu(caller.permissions()).stream().filter(program -> packages.shows(caller.tenant(), program.getCode())).toList();
        return mapper.toResponse(caller, tenants.nameOf(caller.tenant()), office, menu, caller.locale());
    }
}
