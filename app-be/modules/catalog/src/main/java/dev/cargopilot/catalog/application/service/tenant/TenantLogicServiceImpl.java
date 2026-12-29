package dev.cargopilot.catalog.application.service.tenant;

import dev.cargopilot.catalog.application.dto.tenant.LogicChange;
import dev.cargopilot.catalog.application.dto.tenant.TenantLogicResponse;
import dev.cargopilot.catalog.application.port.in.TenantLogicService;
import dev.cargopilot.catalog.application.port.out.SoldProgramStore;
import dev.cargopilot.catalog.application.port.out.TenantStore;
import dev.cargopilot.catalog.application.service.copy.CatalogReload;
import dev.cargopilot.catalog.config.CatalogDatabase;
import dev.cargopilot.catalog.domain.model.Program;
import dev.cargopilot.catalog.domain.model.Tenant;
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
    private final TenantStore tenants;
    private final SoldProgramStore programs;
    private final LogicOptions options;
    private final Saves saves;
    private final TenantLogicSave steps;
    private final CatalogReload reload;

    TenantLogicServiceImpl(TenantStore tenants, SoldProgramStore programs, LogicOptions options, Saves saves, TenantLogicSave steps, CatalogReload reload) {
        this.tenants = tenants;
        this.programs = programs;
        this.options = options;
        this.saves = saves;
        this.steps = steps;
        this.reload = reload;
    }

    @Override
    public TenantLogicResponse logic(String code, Locale locale) {
        return answer(existing(code), locale);
    }

    @Override
    @Transactional(CatalogDatabase.TRANSACTIONS)
    public TenantLogicResponse change(String code, LogicChange body, Locale locale) {
        var tenant = saves.change(steps, existing(code).getId(), body.version(), body);
        reload.loadAfterCommit();
        return answer(tenant, locale);
    }

    private TenantLogicResponse answer(Tenant tenant, Locale locale) {
        var names = programs.findAllByOrderByName().stream().collect(Collectors.toMap(Program::getCode, program -> Names.in(locale, program.getName(), program.getNames())));
        return new TenantLogicResponse(tenant.getCode(), tenant.getVersion(), options.show(tenant.getLogic(), tenant.getCountry(), names, locale));
    }

    private Tenant existing(String code) {
        return tenants.findByCode(code).orElseThrow(() -> Problem.notFound("tenant", code));
    }
}
