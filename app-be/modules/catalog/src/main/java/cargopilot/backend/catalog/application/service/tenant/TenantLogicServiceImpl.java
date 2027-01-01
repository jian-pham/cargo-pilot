package cargopilot.backend.catalog.application.service.tenant;

import cargopilot.backend.catalog.application.dto.tenant.LogicChange;
import cargopilot.backend.catalog.application.dto.tenant.TenantLogicResponse;
import cargopilot.backend.catalog.application.port.in.TenantLogicService;
import cargopilot.backend.catalog.application.port.out.SoldProgramStore;
import cargopilot.backend.catalog.application.port.out.TenantStore;
import cargopilot.backend.catalog.application.service.copy.CatalogReload;
import cargopilot.backend.catalog.application.service.tenant.save.TenantLogicSave;
import cargopilot.backend.catalog.config.CatalogDatabase;
import cargopilot.backend.catalog.domain.model.Program;
import cargopilot.backend.catalog.domain.model.Tenant;
import cargopilot.backend.common.error.Problem;
import cargopilot.backend.common.i18n.Names;
import cargopilot.backend.common.logic.LogicOptions;
import cargopilot.backend.common.saving.RecordGate;
import cargopilot.backend.common.saving.StepOrders;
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
    private final StepOrders orders;
    private final RecordGate gate;
    private final TenantLogicSave steps;
    private final CatalogReload reload;

    TenantLogicServiceImpl(TenantStore tenants, SoldProgramStore programs, LogicOptions options, StepOrders orders, RecordGate gate, TenantLogicSave steps, CatalogReload reload) {
        this.tenants = tenants;
        this.programs = programs;
        this.options = options;
        this.orders = orders;
        this.gate = gate;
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
        var tenant = gate.update(steps, existing(code).getId(), body.version(), body);
        reload.loadAfterCommit();
        return answer(tenant, locale);
    }

    private TenantLogicResponse answer(Tenant tenant, Locale locale) {
        var names = programs.findAllByOrderByName().stream().collect(Collectors.toMap(Program::getCode, program -> Names.in(locale, program.getName(), program.getNames())));
        return new TenantLogicResponse(tenant.getCode(), tenant.getVersion(), options.show(tenant.getLogic(), tenant.getCountry(), names, locale), orders.show(tenant.getStepOrders()));
    }

    private Tenant existing(String code) {
        return tenants.findByCode(code).orElseThrow(() -> Problem.notFound("tenant", code));
    }
}
