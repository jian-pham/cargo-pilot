package dev.cargopilot.platform.service.impl;

import dev.cargopilot.common.tenancy.TenantRegistry;
import dev.cargopilot.common.web.RequestContext;
import dev.cargopilot.platform.dto.ContextResponse;
import dev.cargopilot.platform.entity.ProgramControl;
import dev.cargopilot.platform.mapper.ContextMapper;
import dev.cargopilot.platform.repository.AppUserRepository;
import dev.cargopilot.platform.repository.OfficeRepository;
import dev.cargopilot.platform.repository.ProgramControlRepository;
import dev.cargopilot.platform.repository.ProgramRepository;
import dev.cargopilot.platform.service.ContextService;
import dev.cargopilot.platform.service.ShortcutService;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
class ContextServiceImpl implements ContextService {
    private final ProgramRepository programs;
    private final ProgramControlRepository controls;
    private final OfficeRepository offices;
    private final AppUserRepository users;
    private final TenantRegistry tenants;
    private final ShortcutService shortcuts;
    private final ContextMapper mapper;

    ContextServiceImpl(ProgramRepository programs, ProgramControlRepository controls, OfficeRepository offices, AppUserRepository users, TenantRegistry tenants,
            ShortcutService shortcuts, ContextMapper mapper) {
        this.programs = programs;
        this.controls = controls;
        this.offices = offices;
        this.users = users;
        this.tenants = tenants;
        this.shortcuts = shortcuts;
        this.mapper = mapper;
    }

    @Override
    public ContextResponse contextOf(RequestContext caller) {
        var office = offices.findByCode(caller.office()).orElseThrow();
        var menu = programs.findMenu(caller.permissions(), users.existsByLoginIdAndActiveTrueAndRolesSystemTrue(caller.loginId()));
        var allowed = controls.findByCodeInOrderBySortOrderAscIdAsc(caller.permissions()).stream().filter(control -> control.getProgramCode() != null)
                .collect(Collectors.groupingBy(ProgramControl::getProgramCode));
        return mapper.toResponse(caller, tenants.nameOf(caller.tenant()), office, menu, shortcuts.of(caller.loginId()), allowed, caller.locale());
    }
}
