package dev.cargopilot.platform.service.impl;

import dev.cargopilot.common.security.PackageCheck;
import dev.cargopilot.common.tenancy.TenantRegistry;
import dev.cargopilot.common.web.RequestContext;
import dev.cargopilot.platform.dto.ContextResponse;
import dev.cargopilot.platform.entity.ProgramControl;
import dev.cargopilot.platform.mapper.ContextMapper;
import dev.cargopilot.platform.repository.OfficeRepository;
import dev.cargopilot.platform.repository.ProgramControlRepository;
import dev.cargopilot.platform.repository.ProgramRepository;
import dev.cargopilot.platform.service.ContextService;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
class ContextServiceImpl implements ContextService {
    private final ProgramRepository programs;
    private final ProgramControlRepository controls;
    private final OfficeRepository offices;
    private final TenantRegistry tenants;
    private final PackageCheck packages;
    private final ContextMapper mapper;

    ContextServiceImpl(ProgramRepository programs, ProgramControlRepository controls, OfficeRepository offices, TenantRegistry tenants, PackageCheck packages, ContextMapper mapper) {
        this.programs = programs;
        this.controls = controls;
        this.offices = offices;
        this.tenants = tenants;
        this.packages = packages;
        this.mapper = mapper;
    }

    @Override
    public ContextResponse contextOf(RequestContext caller) {
        var office = offices.findByCode(caller.office()).orElseThrow();
        var menu = programs.findMenu(caller.permissions()).stream().filter(program -> packages.shows(caller.tenant(), program.getCode())).toList();
        var allowed = controls.findByCodeInOrderBySortOrderAscIdAsc(caller.permissions()).stream().filter(control -> control.getProgramCode() != null)
                .collect(Collectors.groupingBy(ProgramControl::getProgramCode));
        return mapper.toResponse(caller, tenants.nameOf(caller.tenant()), office, menu, allowed, caller.locale());
    }
}
