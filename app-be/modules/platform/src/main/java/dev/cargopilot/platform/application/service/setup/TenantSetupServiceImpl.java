package dev.cargopilot.platform.application.service.setup;

import dev.cargopilot.common.error.Problem;
import dev.cargopilot.common.history.ActivityAction;
import dev.cargopilot.common.history.ActivityLog;
import dev.cargopilot.common.i18n.Languages;
import dev.cargopilot.common.mapping.TextCleaner;
import dev.cargopilot.common.signin.PasswordLinks;
import dev.cargopilot.common.signin.SignIn;
import dev.cargopilot.common.tenancy.TenantContext;
import dev.cargopilot.platform.api.AdministratorLink;
import dev.cargopilot.platform.api.TenantSetupService;
import dev.cargopilot.platform.application.port.out.AppUserStore;
import dev.cargopilot.platform.application.port.out.OfficeStore;
import dev.cargopilot.platform.application.port.out.RoleStore;
import dev.cargopilot.platform.domain.error.PlatformError;
import dev.cargopilot.platform.domain.model.AppUser;
import dev.cargopilot.platform.domain.model.Office;
import dev.cargopilot.platform.domain.model.RefreshToken;
import dev.cargopilot.platform.domain.model.Role;
import java.time.Instant;
import java.time.ZoneId;
import java.util.List;
import java.util.Map;
import java.util.Set;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional
class TenantSetupServiceImpl implements TenantSetupService {
    private final OfficeStore offices;
    private final RoleStore roles;
    private final AppUserStore users;
    private final SignIn<AppUser, RefreshToken> signIn;
    private final PasswordLinks links;
    private final ActivityLog activities;
    private final Languages languages;

    TenantSetupServiceImpl(OfficeStore offices, RoleStore roles, AppUserStore users, SignIn<AppUser, RefreshToken> signIn, PasswordLinks links, ActivityLog activities,
            Languages languages) {
        this.offices = offices;
        this.roles = roles;
        this.users = users;
        this.signIn = signIn;
        this.links = links;
        this.activities = activities;
        this.languages = languages;
    }

    @Override
    public void prepareFirstOffice(ZoneId zone) {
        // A migration made it, with UTC because it cannot know better.
        offices.findByCode(Office.FIRST).filter(Office::isUntouched).ifPresent(office -> office.setTimeZone(zone));
    }

    @Override
    public void prepareRoles(Map<String, Set<String>> rights) {
        if (users.count() > 0) {
            return;
        }
        roles.findByCodeIn(rights.keySet()).stream().filter(role -> !role.isSystem()).forEach(role -> role.allowOnly(rights.get(role.getCode())));
    }

    @Override
    public AdministratorLink inviteAdministrator(String loginId, String displayName, String email) {
        // One at a time, or two calls could each add a first administrator.
        var administrators = roles.findForUpdate(Role.ADMINISTRATOR).orElseThrow();
        var user = users.findByLoginId(loginId).orElseGet(() -> add(loginId, displayName, email, administrators));
        if (!user.isActive() || !user.isAdministrator()) {
            throw Problem.of(PlatformError.NOT_ADMINISTRATOR, loginId + " is not an active administrator");
        }
        // The company must see that somebody from outside can now sign in as this user.
        activities.add(ActivityAction.MAKE_LINK, user, loginId);
        Instant until = Instant.now().plus(links.ttl());
        return new AdministratorLink(links.ofTenant(TenantContext.current(), signIn.makeLink(user, until)), until);
    }

    private AppUser add(String loginId, String displayName, String email, Role administrators) {
        if (users.existsByRolesCodeAndActiveTrue(Role.ADMINISTRATOR)) {
            throw Problem.of(PlatformError.ADMINISTRATOR_EXISTS, "the company has an active administrator");
        }
        return users.saveAndFlush(new AppUser(loginId, TextCleaner.clean(displayName), TextCleaner.clean(email), Office.FIRST, List.of(administrators), languages.defaultCode()));
    }
}
