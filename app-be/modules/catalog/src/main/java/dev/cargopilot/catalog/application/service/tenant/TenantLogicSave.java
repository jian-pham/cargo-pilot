package dev.cargopilot.catalog.application.service.tenant;

import dev.cargopilot.catalog.application.dto.tenant.LogicChange;
import dev.cargopilot.catalog.application.port.out.TenantStore;
import dev.cargopilot.catalog.application.service.audit.AuditTrail;
import dev.cargopilot.catalog.domain.model.AuditAction;
import dev.cargopilot.catalog.domain.model.Tenant;
import dev.cargopilot.common.error.Problem;
import dev.cargopilot.common.logic.LogicOptions;
import dev.cargopilot.common.saving.SaveSteps;
import dev.cargopilot.common.saving.Saving;
import java.util.HashMap;
import org.springframework.stereotype.Component;

/** The logic options of a tenant. Everything else about it is saved by its own service. */
@Component
class TenantLogicSave implements SaveSteps<Void, LogicChange, Tenant> {
    private final TenantStore repository;
    private final LogicOptions options;
    private final AuditTrail audit;

    TenantLogicSave(TenantStore repository, LogicOptions options, AuditTrail audit) {
        this.repository = repository;
        this.options = options;
        this.audit = audit;
    }

    @Override
    public String name() {
        return "tenant";
    }

    @Override
    public TenantStore repository() {
        return repository;
    }

    @Override
    public Object remember(Tenant tenant) {
        return AuditTrail.LogicFacts.of(tenant.getLogic());
    }

    @Override
    public Tenant create(Void nothing) {
        throw new UnsupportedOperationException("TenantServiceImpl makes tenants");
    }

    /** What is wrong is refused here, because it cannot be put into the record. All of it at once. */
    @Override
    public void change(Tenant tenant, LogicChange body) {
        var wrong = options.problemsOf(body.values());
        if (!wrong.isEmpty()) {
            throw Problem.fields(wrong);
        }
        var logic = new HashMap<>(options.unknownIn(tenant.getLogic()));
        logic.putAll(options.tidy(body.values()));
        tenant.setLogic(logic);
    }

    @Override
    public void after(Saving<Tenant> saving) {
        var before = saving.stored(AuditTrail.LogicFacts.class);
        var after = AuditTrail.LogicFacts.of(saving.record().getLogic());
        if (!after.equals(before)) {
            audit.add(AuditAction.CHANGE_LOGIC, saving.record().getCode(), before, after);
        }
    }
}
