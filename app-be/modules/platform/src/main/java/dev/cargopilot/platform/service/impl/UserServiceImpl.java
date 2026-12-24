package dev.cargopilot.platform.service.impl;

import dev.cargopilot.common.error.CommonError;
import dev.cargopilot.common.error.FieldError;
import dev.cargopilot.common.error.Problem;
import dev.cargopilot.common.history.ChangeResponse;
import dev.cargopilot.common.history.History;
import dev.cargopilot.common.mapping.TextCleaner;
import dev.cargopilot.common.paging.PageQuery;
import dev.cargopilot.common.paging.PageResult;
import dev.cargopilot.common.security.PackageCheck;
import dev.cargopilot.common.settings.CompanySettings;
import dev.cargopilot.common.signin.PasswordLinks;
import dev.cargopilot.common.signin.SignIn;
import dev.cargopilot.common.tenancy.TenantPackages;
import dev.cargopilot.common.time.TimeMapper;
import dev.cargopilot.common.web.RequestContext;
import dev.cargopilot.platform.constant.PlatformError;
import dev.cargopilot.platform.dto.NewUser;
import dev.cargopilot.platform.dto.PasswordLinkResponse;
import dev.cargopilot.platform.dto.UserChange;
import dev.cargopilot.platform.dto.UserCreated;
import dev.cargopilot.platform.dto.UserLimitResponse;
import dev.cargopilot.platform.dto.UserResponse;
import dev.cargopilot.platform.entity.AppUser;
import dev.cargopilot.platform.entity.Office;
import dev.cargopilot.platform.entity.RefreshToken;
import dev.cargopilot.platform.entity.Role;
import dev.cargopilot.platform.mapper.UserMapper;
import dev.cargopilot.platform.repository.AppUserRepository;
import dev.cargopilot.platform.repository.OfficeRepository;
import dev.cargopilot.platform.repository.RoleRepository;
import dev.cargopilot.platform.service.RightsService;
import dev.cargopilot.platform.service.UserService;
import java.time.Instant;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Each change is all or nothing: when the sessions of somebody cannot be ended, nothing has changed. */
@Service
@Transactional(readOnly = true)
class UserServiceImpl implements UserService {
    private static final Sort BY_LOGIN = Sort.by("loginId");

    private final AppUserRepository users;
    private final RoleRepository roles;
    private final OfficeRepository offices;
    private final SignIn<AppUser, RefreshToken> signIn;
    private final PasswordLinks links;
    private final RightsService rights;
    private final PackageCheck packages;
    private final TenantPackages subscriptions;
    private final UserMapper mapper;
    private final History history;
    private final CompanySettings settings;

    UserServiceImpl(AppUserRepository users, RoleRepository roles, OfficeRepository offices, SignIn<AppUser, RefreshToken> signIn, PasswordLinks links,
            RightsService rights, PackageCheck packages, TenantPackages subscriptions, UserMapper mapper, History history,
            CompanySettings settings) {
        this.users = users;
        this.roles = roles;
        this.offices = offices;
        this.signIn = signIn;
        this.links = links;
        this.rights = rights;
        this.packages = packages;
        this.subscriptions = subscriptions;
        this.mapper = mapper;
        this.history = history;
        this.settings = settings;
    }

    @Override
    public PageResult<UserResponse> list(PageQuery asked, String office) {
        var query = asked.orSize(() -> settings.pageSize("ADM_ORG_USR"));
        var byCode = offices.findAll().stream().collect(Collectors.toMap(Office::getCode, Function.identity()));
        return PageResult.of(query, users.search(query.like(), office, query.toPageable(BY_LOGIN)), user -> mapper.toResponse(user, byCode.get(user.getOfficeCode())));
    }

    @Override
    public UserLimitResponse limit(RequestContext caller) {
        return new UserLimitResponse(users.countByActiveTrue(), subscriptions.subscriptionOf(caller.tenant()).maxUsers());
    }

    @Override
    public PageResult<ChangeResponse> history(long id, PageQuery query) {
        return history.changesOf(AppUser.class, users.findById(id).orElseThrow(() -> unknown(id)).getId(), query);
    }

    @Override
    public UserResponse get(long id) {
        return answer(users.findById(id).orElseThrow(() -> unknown(id)));
    }

    @Override
    @Transactional
    public UserCreated create(NewUser body, RequestContext caller) {
        packages.requireSaving(caller.tenant());
        oneAtATime();
        var given = known(body.roles());
        rights.requireOwnRoles(caller.loginId(), given);
        requireActiveOffice(body.office());
        requireRoom(caller.tenant());
        var user = users.saveAndFlush(new AppUser(body.loginId(), TextCleaner.clean(body.displayName()), TextCleaner.clean(body.email()), body.office(), given,
                body.language()));
        var link = link(user, caller);
        // Flushed again, because the link is a change too and the answer carries the version.
        return new UserCreated(answer(users.saveAndFlush(user)), link.link(), link.expiresAt());
    }

    @Override
    @Transactional
    public UserResponse change(long id, UserChange body, RequestContext caller) {
        oneAtATime();
        var user = users.findForUpdate(id).orElseThrow(() -> unknown(id));
        boolean stops = user.isActive() && !body.active();
        boolean starts = !user.isActive() && body.active();
        if (!stops) {
            packages.requireSaving(caller.tenant());
        }
        Problem.checkVersion(body.version(), user.getVersion());

        var wanted = known(body.roles());
        // Making somebody active again gives them back all they had.
        var given = new HashSet<>(wanted);
        if (!starts) {
            given.removeAll(user.getRoles());
        }
        rights.requireOwnRoles(caller.loginId(), given);
        if (starts || !body.office().equals(user.getOfficeCode())) {
            requireActiveOffice(body.office());
        }
        String email = TextCleaner.clean(body.email());
        if (body.active() && email == null) {
            throw Problem.field("email", FieldError.MISSING);
        }
        boolean staysAdministrator = body.active() && wanted.stream().anyMatch(role -> role.getCode().equals(Role.ADMINISTRATOR));
        if (user.isActive() && user.isAdministrator() && !staysAdministrator && users.countByRolesCodeAndActiveTrue(Role.ADMINISTRATOR) == 1) {
            throw Problem.of(CommonError.LAST_ADMINISTRATOR, user.getLoginId() + " is the last active administrator");
        }
        if (starts) {
            requireRoom(caller.tenant());
        }
        if (stops) {
            signIn.endAll(user);
        }
        user.change(TextCleaner.clean(body.displayName()), email, body.office(), wanted, body.language(), body.active());
        return answer(users.saveAndFlush(user));
    }

    /** Asks nothing about the subscription: a password can be changed also after its end. */
    @Override
    @Transactional
    public PasswordLinkResponse makeLink(long id, RequestContext caller) {
        var user = users.findForUpdate(id).orElseThrow(() -> unknown(id));
        if (!user.isActive()) {
            throw Problem.of(PlatformError.USER_INACTIVE, user.getLoginId() + " is not active, so a link would open nothing");
        }
        rights.requireOwnRoles(caller.loginId(), user.getRoles());
        return link(user, caller);
    }

    private PasswordLinkResponse link(AppUser user, RequestContext caller) {
        Instant until = Instant.now().plus(links.ttl());
        return new PasswordLinkResponse(links.ofTenant(caller.tenant(), signIn.makeLink(user, until)), TimeMapper.toUserTime(until));
    }

    /** Or two calls could each take the last place of the package, or each remove one of the last two administrators. */
    private void oneAtATime() {
        roles.findForUpdate(Role.ADMINISTRATOR).orElseThrow();
    }

    private void requireRoom(String tenant) {
        int most = subscriptions.subscriptionOf(tenant).maxUsers();
        if (users.countByActiveTrue() >= most) {
            throw Problem.of(PlatformError.USER_LIMIT_REACHED, "the package allows " + most + " active users", most);
        }
    }

    private void requireActiveOffice(String code) {
        if (offices.findByCode(code).filter(Office::isActive).isEmpty()) {
            throw Problem.field("office", FieldError.INVALID);
        }
    }

    private List<Role> known(Set<String> codes) {
        var found = roles.findByCodeIn(codes);
        if (found.size() != codes.size()) {
            throw Problem.field("roles", FieldError.INVALID);
        }
        return found;
    }

    private UserResponse answer(AppUser user) {
        return mapper.toResponse(user, offices.findByCode(user.getOfficeCode()).orElseThrow());
    }

    private static Problem unknown(long id) {
        return Problem.notFound("user", id);
    }
}
