package dev.cargopilot.catalog.service.impl;

import dev.cargopilot.catalog.config.CatalogCopy;
import dev.cargopilot.catalog.constant.CatalogDatabase;
import dev.cargopilot.catalog.dto.LogicChange;
import dev.cargopilot.catalog.dto.TenantLogicResponse;
import dev.cargopilot.catalog.entity.Program;
import dev.cargopilot.catalog.entity.Tenant;
import dev.cargopilot.catalog.repository.SoldProgramRepository;
import dev.cargopilot.catalog.repository.TenantRepository;
import dev.cargopilot.catalog.service.TenantLogicService;
import dev.cargopilot.common.error.Problem;
import dev.cargopilot.common.i18n.Names;
import dev.cargopilot.common.logic.LogicOptions;
import dev.cargopilot.common.saving.Saves;
import java.util.Locale;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(transactionManager = CatalogDatabase.TRANSACTIONS, readOnly = true)
class TenantLogicServiceImpl implements TenantLogicService {
    private final TenantRepository tenants;
    private final SoldProgramRepository programs;
    private final LogicOptions options;
    private final Saves saves;
    private final TenantLogicSave steps;
    private final CatalogCopy copy;

    TenantLogicServiceImpl(TenantRepository tenants, SoldProgramRepository programs, LogicOptions options, Saves saves, TenantLogicSave steps, CatalogCopy copy) {
        this.tenants = tenants;
        this.programs = programs;
        this.options = options;
        this.saves = saves;
        this.steps = steps;
        this.copy = copy;
    }

    @Override
    public TenantLogicResponse logic(String code, Locale locale) {
        return answer(existing(code), locale);
    }

    @Override
    @Transactional(CatalogDatabase.TRANSACTIONS)
    public TenantLogicResponse change(String code, LogicChange body, Locale locale) {
        var tenant = saves.change(steps, existing(code).getId(), body.version(), body);
        copy.loadAfterCommit();
        return answer(tenant, locale);
    }

    private TenantLogicResponse answer(Tenant tenant, Locale locale) {
        var names = programs.findAllByOrderByName().stream().collect(Collectors.toMap(Program::getCode, program -> Names.in(locale, program.getName(), program.getNames())));
        return new TenantLogicResponse(tenant.getCode(), tenant.getVersion(), options.show(tenant.getLogic(), names, locale));
    }

    private Tenant existing(String code) {
        return tenants.findByCode(code).orElseThrow(() -> Problem.notFound("tenant", code));
    }
}
