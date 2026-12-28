package dev.cargopilot.catalog.application.service.administrator;

import dev.cargopilot.catalog.domain.model.SystemAccount;

/** A system administrator as the audit log has them. */
record AdministratorFacts(String loginId, String displayName, boolean active) {
    static AdministratorFacts of(SystemAccount account) {
        return new AdministratorFacts(account.getLoginId(), account.getDisplayName(), account.isActive());
    }
}
