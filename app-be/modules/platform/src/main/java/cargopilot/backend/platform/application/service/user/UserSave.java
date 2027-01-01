package cargopilot.backend.platform.application.service.user;

import cargopilot.backend.common.error.CommonError;
import cargopilot.backend.common.error.FieldError;
import cargopilot.backend.common.error.Problem;
import cargopilot.backend.common.mapping.TextCleaner;
import cargopilot.backend.common.saving.step.SaveSteps;
import cargopilot.backend.common.saving.step.Saving;
import cargopilot.backend.common.signin.SignIn;
import cargopilot.backend.common.tenancy.port.TenantPackages;
import cargopilot.backend.common.web.RequestContext;
import cargopilot.backend.platform.application.dto.signin.PasswordLinkResponse;
import cargopilot.backend.platform.application.dto.user.NewUser;
import cargopilot.backend.platform.application.dto.user.UserChange;
import cargopilot.backend.platform.application.port.in.RightsService;
import cargopilot.backend.platform.application.port.out.AppUserStore;
import cargopilot.backend.platform.application.port.out.OfficeStore;
import cargopilot.backend.platform.application.port.out.RoleStore;
import cargopilot.backend.platform.domain.error.PlatformError;
import cargopilot.backend.platform.domain.model.AppUser;
import cargopilot.backend.platform.domain.model.Office;
import cargopilot.backend.platform.domain.model.RefreshToken;
import cargopilot.backend.platform.domain.model.Role;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

/**
 * Made for one call, because it asks what the caller may give away and answers the link of a new user. The service holds the lock of all
 * users before it.
 */
class UserSave implements SaveSteps<NewUser, UserChange, AppUser> {
    private record Before(boolean active, boolean administrator, String office) {}

    private final AppUserStore users;
    private final RoleStore roles;
    private final OfficeStore offices;
    private final RightsService rights;
    private final TenantPackages subscriptions;
    private final SignIn<AppUser, RefreshToken> signIn;
    private final UserLinks links;
    private final RequestContext caller;
    private PasswordLinkResponse link;

    UserSave(AppUserStore users, RoleStore roles, OfficeStore offices, RightsService rights, TenantPackages subscriptions,
            SignIn<AppUser, RefreshToken> signIn, UserLinks links, RequestContext caller) {
        this.users = users;
        this.roles = roles;
        this.offices = offices;
        this.rights = rights;
        this.subscriptions = subscriptions;
        this.signIn = signIn;
        this.links = links;
        this.caller = caller;
    }

    /** Of the user who was added. */
    PasswordLinkResponse link() {
        return link;
    }

    @Override
    public String name() {
        return "user";
    }

    @Override
    public AppUserStore repository() {
        return users;
    }

    @Override
    public Object remember(AppUser user) {
        return new Before(user.isActive(), user.isAdministrator(), user.getOfficeCode());
    }

    @Override
    public AppUser create(NewUser body) {
        var given = known(body.roles());
        rights.requireOwnRoles(caller.loginId(), given);
        return new AppUser(body.loginId(), TextCleaner.clean(body.displayName()), TextCleaner.clean(body.email()), body.office(), given, body.language());
    }

    /**
     * The rights are asked here and not in the check: whoever changes their own user would have the new roles by then, and could give
     * themselves any.
     */
    @Override
    public void change(AppUser user, UserChange body) {
        var wanted = known(body.roles());
        var given = new HashSet<>(wanted);
        // Making somebody active again gives them back all they had.
        if (user.isActive() || !body.active()) {
            given.removeAll(user.getRoles());
        }
        rights.requireOwnRoles(caller.loginId(), given);
        user.change(TextCleaner.clean(body.displayName()), TextCleaner.clean(body.email()), body.office(), wanted, body.language(), body.active());
    }

    /** One after the other, as each of them is a refusal of its own. The queries leave this user out, whose new values may be written already. */
    @Override
    public void check(Saving<AppUser> saving) {
        var user = saving.record();
        var before = saving.stored(Before.class);
        boolean starts = before == null || !before.active() && user.isActive();
        if (starts || !user.getOfficeCode().equals(before.office())) {
            requireActiveOffice(user);
        }
        if (before != null) {
            requireEmail(user);
            requireAnotherAdministrator(user, before);
        }
        if (starts) {
            requirePlace(user, before == null);
        }
    }

    private void requireActiveOffice(AppUser user) {
        if (offices.findByCode(user.getOfficeCode()).filter(Office::isActive).isEmpty()) {
            throw Problem.field("office", FieldError.INVALID);
        }
    }

    private static void requireEmail(AppUser user) {
        if (user.isActive() && user.getEmail() == null) {
            throw Problem.field("email", FieldError.MISSING);
        }
    }

    private void requireAnotherAdministrator(AppUser user, Before before) {
        boolean leaves = before.active() && before.administrator() && !(user.isActive() && user.isAdministrator());
        if (leaves && !users.existsByIdNotAndRolesCodeAndActiveTrue(user.getId(), Role.ADMINISTRATOR)) {
            throw Problem.of(CommonError.LAST_ADMINISTRATOR, user.getLoginId() + " is the last active administrator");
        }
    }

    /** The package says how many can be active. */
    private void requirePlace(AppUser user, boolean added) {
        int most = subscriptions.subscriptionOf(caller.tenant()).maxUsers();
        long others = added ? users.countByActiveTrue() : users.countByIdNotAndActiveTrue(user.getId());
        if (others >= most) {
            throw Problem.of(PlatformError.USER_LIMIT_REACHED, "the package allows " + most + " active users", most);
        }
    }

    /** The link of a new user is a change of the record too. */
    @Override
    public void writeLines(Saving<AppUser> saving) {
        if (saving.added()) {
            link = links.make(saving.record(), caller.tenant());
        }
    }

    @Override
    public void after(Saving<AppUser> saving) {
        if (!saving.added() && saving.stored(Before.class).active() && !saving.record().isActive()) {
            signIn.endAll(saving.record());
        }
    }

    private List<Role> known(Set<String> codes) {
        var found = roles.findByCodeIn(codes);
        if (found.size() != codes.size()) {
            throw Problem.field("roles", FieldError.INVALID);
        }
        return found;
    }
}
