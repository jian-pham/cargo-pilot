package cargopilot.backend.catalog.application.service.administrator;

import cargopilot.backend.catalog.domain.model.SystemAccount;

/** A system administrator as the audit log has them. */
record AdministratorFacts(String loginId, String displayName, boolean active) {
    static AdministratorFacts of(SystemAccount account) {
        return new AdministratorFacts(account.getLoginId(), account.getDisplayName(), account.isActive());
    }
}
