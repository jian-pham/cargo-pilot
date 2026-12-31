package cargopilot.backend.common.security;

import cargopilot.backend.common.error.CommonError;
import cargopilot.backend.common.error.Problem;
import cargopilot.backend.common.tenancy.PackageUse;
import cargopilot.backend.common.tenancy.port.TenantPackages;
import org.springframework.http.HttpMethod;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Component;

/** Is the program on, and does the company's package have it? The access rules say which program a call belongs to. */
@Component
public class PackageCheck {
    /** Caught by the handler of refusals, which answers with the code. */
    public static class RefusedException extends AccessDeniedException {
        private final transient CommonError error;

        public RefusedException(CommonError error, String detail) {
            super(detail);
            this.error = error;
        }

        public CommonError error() {
            return error;
        }
    }

    private final TenantPackages packages;

    PackageCheck(TenantPackages packages) {
        this.packages = packages;
    }

    /** Whether the company can use this screen today. */
    public boolean shows(String tenant, String program) {
        var use = packages.useOf(tenant, program);
        return use == PackageUse.FULL || use == PackageUse.READ_ONLY;
    }

    /** Refuses a program that {@link #shows} does not show, with the reason. */
    public void requireShown(String tenant, String program) {
        if (packages.useOf(tenant, program) == PackageUse.OFF) {
            throw Problem.of(CommonError.PROGRAM_OFF, "the program " + program + " is turned off");
        }
        if (!shows(tenant, program)) {
            throw Problem.of(CommonError.NOT_IN_PACKAGE, "the package does not have the program " + program);
        }
    }

    /**
     * For a service whose calls belong to no program, such as the roles: after the end of the subscription they only read, like
     * everything else. The few things that stay possible do not ask (users-and-offices.md, rule 9).
     */
    public void requireSaving(String tenant) {
        switch (packages.subscriptionOf(tenant).use()) {
            case FULL -> { }
            case READ_ONLY -> throw Problem.of(CommonError.SUBSCRIPTION_READ_ONLY, "the subscription has ended, only reading works");
            case ENDED, NOT_IN_PACKAGE, OFF -> throw Problem.of(CommonError.SUBSCRIPTION_ENDED, "the company has no subscription, or it ended");
        }
    }

    /** @throws RefusedException when the program is off or the package does not allow the call */
    public void require(String tenant, AccessRule rule) {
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
            case OFF -> throw new RefusedException(CommonError.PROGRAM_OFF, "the program " + rule.program() + " is turned off");
            case NOT_IN_PACKAGE -> throw new RefusedException(CommonError.NOT_IN_PACKAGE, "the package does not have the program " + rule.program());
        }
    }
}
