package cargopilot.backend.catalog.application.service.tenant.save;

import cargopilot.backend.catalog.application.dto.tenant.LogicChange;
import cargopilot.backend.catalog.application.port.out.TenantStore;
import cargopilot.backend.catalog.application.service.audit.AuditTrail;
import cargopilot.backend.catalog.application.service.tenant.util.LogicFacts;
import cargopilot.backend.catalog.domain.model.AuditAction;
import cargopilot.backend.catalog.domain.model.Tenant;
import cargopilot.backend.common.error.Problem;
import cargopilot.backend.common.logic.LogicOptions;
import cargopilot.backend.common.saving.step.SaveSteps;
import cargopilot.backend.common.saving.step.Saving;
import java.util.HashMap;
import org.springframework.stereotype.Component;

/** The logic options of a tenant. Everything else about it is saved by its own service. */
@Component
public class TenantLogicSave implements SaveSteps<Void, LogicChange, Tenant> {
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
        return LogicFacts.of(tenant.getLogic());
    }

    @Override
    public Tenant create(Void nothing) {
        throw new UnsupportedOperationException("TenantRegistration makes tenants");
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
        var before = saving.stored(LogicFacts.class);
        var after = LogicFacts.of(saving.record().getLogic());
        if (!after.equals(before)) {
            audit.add(AuditAction.CHANGE_LOGIC, saving.record().getCode(), before, after);
        }
    }
}
