package dev.cargopilot.catalog.service.impl;

import dev.cargopilot.catalog.constant.AuditAction;
import dev.cargopilot.catalog.constant.CatalogError;
import dev.cargopilot.catalog.constant.TenantState;
import dev.cargopilot.catalog.dto.FirstAdministrator;
import dev.cargopilot.catalog.dto.PasswordLinkResponse;
import dev.cargopilot.catalog.repository.TenantRepository;
import dev.cargopilot.catalog.service.FirstAdministratorService;
import dev.cargopilot.common.error.Problem;
import dev.cargopilot.common.tenancy.TenantContext;
import dev.cargopilot.common.time.TimeMapper;
import dev.cargopilot.platform.api.TenantSetupService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
class FirstAdministratorServiceImpl implements FirstAdministratorService {
    private final TenantRepository tenants;
    private final TenantSetupService setup;
    private final AuditTrail audit;

    FirstAdministratorServiceImpl(TenantRepository tenants, TenantSetupService setup, AuditTrail audit) {
        this.tenants = tenants;
        this.setup = setup;
        this.audit = audit;
    }

    /**
     * Two databases, so two transactions. The one of the catalog is around the other: when the company refuses, the line in
     * the log goes too, and when the line cannot be kept, nobody gets to see the link.
     */
    @Override
    @Transactional("catalogTransactionManager")
    public PasswordLinkResponse makeLink(String code, FirstAdministrator request) {
        var tenant = tenants.findByCode(code).orElseThrow(() -> Problem.notFound("tenant", code));
        if (tenant.getState() != TenantState.ACTIVE) {
            throw Problem.of(CatalogError.TENANT_STATE, "not possible while the company is " + tenant.getState());
        }
        audit.add(AuditAction.FIRST_ADMINISTRATOR_LINK, code, null, new AuditTrail.FirstAdministrator(request.loginId()));
        var link = TenantContext.call(code, () -> setup.inviteAdministrator(request.loginId(), request.displayName(), request.email()));
        return new PasswordLinkResponse(link.link(), TimeMapper.toUserTime(link.expiresAt()));
    }
}
