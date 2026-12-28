package dev.cargopilot.catalog.application.service.administrator;

import dev.cargopilot.catalog.application.dto.administrator.FirstAdministrator;
import dev.cargopilot.catalog.application.dto.administrator.PasswordLinkResponse;
import dev.cargopilot.catalog.application.port.in.FirstAdministratorService;
import dev.cargopilot.catalog.application.port.out.TenantStore;
import dev.cargopilot.catalog.application.service.audit.AuditTrail;
import dev.cargopilot.catalog.config.CatalogDatabase;
import dev.cargopilot.catalog.domain.error.CatalogError;
import dev.cargopilot.catalog.domain.model.AuditAction;
import dev.cargopilot.catalog.domain.model.TenantState;
import dev.cargopilot.common.error.Problem;
import dev.cargopilot.common.tenancy.TenantContext;
import dev.cargopilot.common.time.TimeMapper;
import dev.cargopilot.platform.api.TenantSetupService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
class FirstAdministratorServiceImpl implements FirstAdministratorService {
    private final TenantStore tenants;
    private final TenantSetupService setup;
    private final AuditTrail audit;

    FirstAdministratorServiceImpl(TenantStore tenants, TenantSetupService setup, AuditTrail audit) {
        this.tenants = tenants;
        this.setup = setup;
        this.audit = audit;
    }

    /**
     * Two databases, so two transactions. The one of the catalog is around the other: when the company refuses, the line in
     * the log goes too, and when the line cannot be kept, nobody gets to see the link.
     */
    @Override
    @Transactional(CatalogDatabase.TRANSACTIONS)
    public PasswordLinkResponse makeLink(String code, FirstAdministrator request) {
        var tenant = tenants.findByCode(code).orElseThrow(() -> Problem.notFound("tenant", code));
        if (tenant.getState() != TenantState.ACTIVE) {
            throw Problem.of(CatalogError.TENANT_STATE, "not possible while the company is " + tenant.getState());
        }
        audit.add(AuditAction.FIRST_ADMINISTRATOR_LINK, code, null, new InvitationFacts(request.loginId()));
        var link = TenantContext.call(code, () -> setup.inviteAdministrator(request.loginId(), request.displayName(), request.email()));
        return new PasswordLinkResponse(link.link(), TimeMapper.toUserTime(link.expiresAt()));
    }
}
