package dev.cargopilot.common.security;

import dev.cargopilot.common.error.CommonError;
import dev.cargopilot.common.error.Problem;
import dev.cargopilot.common.tenancy.PackageUse;
import dev.cargopilot.common.tenancy.TenantPackages;
import java.util.Set;
import java.util.stream.Collectors;
import org.springframework.http.HttpMethod;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Component;

/** Does the company's package have the program? The access rules say which program a call belongs to. */
@Component
public class PackageCheck {
    /** Caught by the handler of refusals, which answers with the code. */
    static class RefusedException extends AccessDeniedException {
        private final transient CommonError error;

        RefusedException(CommonError error, String detail) {
            super(detail);
            this.error = error;
        }

        CommonError error() {
            return error;
        }
    }

    private final TenantPackages packages;
    private final Set<String> sold;

    PackageCheck(AccessRules rules, TenantPackages packages) {
        this.packages = packages;
        this.sold = rules.rules().stream().filter(AccessRule::belongsToProgram).map(AccessRule::program).collect(Collectors.toUnmodifiableSet());
    }

    /** Whether the menu of the company has this screen. One whose calls belong to no program, such as the users, is in every menu. */
    public boolean shows(String tenant, String program) {
        if (!sold.contains(program)) {
            return true;
        }
        var use = packages.useOf(tenant, program);
        return use == PackageUse.FULL || use == PackageUse.READ_ONLY;
    }

    /**
     * For a service whose calls belong to no program, such as the roles: after the end of the subscription they only read, like
     * everything else. The few things that stay possible do not ask (users-and-offices.md, rule 9).
     */
    public void requireSaving(String tenant) {
        switch (packages.subscriptionOf(tenant).use()) {
            case FULL -> { }
            case READ_ONLY -> throw Problem.of(CommonError.SUBSCRIPTION_READ_ONLY, "the subscription has ended, only reading works");
            case ENDED, NOT_IN_PACKAGE -> throw Problem.of(CommonError.SUBSCRIPTION_ENDED, "the company has no subscription, or it ended");
        }
    }

    /** @throws RefusedException when the package does not allow the call */
    void require(String tenant, AccessRule rule) {
        if (!rule.belongsToProgram()) {
            return;
        }
        switch (packages.useOf(tenant, rule.program())) {
            case FULL -> { }
            case READ_ONLY -> {
                if (rule.method() != HttpMethod.GET) {
                    throw new RefusedException(CommonError.SUBSCRIPTION_READ_ONLY, "the subscription has ended, only reading works");
                }
            }
            case ENDED -> throw new RefusedException(CommonError.SUBSCRIPTION_ENDED, "the subscription and its read-only days have ended");
            case NOT_IN_PACKAGE -> throw new RefusedException(CommonError.NOT_IN_PACKAGE, "the package does not have the program " + rule.program());
        }
    }
}
