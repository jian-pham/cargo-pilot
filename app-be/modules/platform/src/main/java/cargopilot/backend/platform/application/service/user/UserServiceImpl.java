package cargopilot.backend.platform.application.service.user;

import cargopilot.backend.common.error.Problem;
import cargopilot.backend.common.history.ChangeResponse;
import cargopilot.backend.common.history.History;
import cargopilot.backend.common.paging.PageQuery;
import cargopilot.backend.common.paging.PageResult;
import cargopilot.backend.common.saving.RecordGate;
import cargopilot.backend.common.security.PackageCheck;
import cargopilot.backend.common.settings.CompanySettings;
import cargopilot.backend.common.signin.SignIn;
import cargopilot.backend.common.tenancy.port.TenantPackages;
import cargopilot.backend.common.web.RequestContext;
import cargopilot.backend.platform.application.dto.signin.PasswordLinkResponse;
import cargopilot.backend.platform.application.dto.user.NewUser;
import cargopilot.backend.platform.application.dto.user.UserChange;
import cargopilot.backend.platform.application.dto.user.UserCreated;
import cargopilot.backend.platform.application.dto.user.UserLimitResponse;
import cargopilot.backend.platform.application.dto.user.UserResponse;
import cargopilot.backend.platform.application.mapper.UserMapper;
import cargopilot.backend.platform.application.port.in.RightsService;
import cargopilot.backend.platform.application.port.in.UserService;
import cargopilot.backend.platform.application.port.out.AppUserStore;
import cargopilot.backend.platform.application.port.out.OfficeStore;
import cargopilot.backend.platform.application.port.out.RoleStore;
import cargopilot.backend.platform.domain.error.PlatformError;
import cargopilot.backend.platform.domain.model.AppUser;
import cargopilot.backend.platform.domain.model.Office;
import cargopilot.backend.platform.domain.model.RefreshToken;
import cargopilot.backend.platform.domain.model.Role;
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

    private final AppUserStore users;
    private final RoleStore roles;
    private final OfficeStore offices;
    private final SignIn<AppUser, RefreshToken> signIn;
    private final UserLinks links;
    private final RightsService rights;
    private final PackageCheck packages;
    private final TenantPackages subscriptions;
    private final UserMapper mapper;
    private final History history;
    private final CompanySettings settings;
    private final RecordGate gate;

    UserServiceImpl(AppUserStore users, RoleStore roles, OfficeStore offices, SignIn<AppUser, RefreshToken> signIn, UserLinks links,
            RightsService rights, PackageCheck packages, TenantPackages subscriptions, UserMapper mapper, History history,
            CompanySettings settings, RecordGate gate) {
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
        this.gate = gate;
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
        var steps = steps(caller);
        var user = gate.create(steps, body);
        return new UserCreated(answer(user), steps.link().link(), steps.link().expiresAt());
    }

    @Override
    @Transactional
    public UserResponse change(long id, UserChange body, RequestContext caller) {
        oneAtATime();
        var user = users.findForUpdate(id).orElseThrow(() -> unknown(id));
        // Somebody can leave also after the end of the subscription.
        boolean stops = user.isActive() && !body.active();
        if (!stops) {
            packages.requireSaving(caller.tenant());
        }
        return answer(gate.update(steps(caller), id, body.version(), body));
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
        return links.make(user, caller.tenant());
    }

    /** Or two calls could each take the last place of the package, or each remove one of the last two administrators. */
    private void oneAtATime() {
        roles.findForUpdate(Role.ADMINISTRATOR).orElseThrow();
    }

    private UserSave steps(RequestContext caller) {
        return new UserSave(users, roles, offices, rights, subscriptions, signIn, links, caller);
    }

    private UserResponse answer(AppUser user) {
        return mapper.toResponse(user, offices.findByCode(user.getOfficeCode()).orElseThrow());
    }

    private static Problem unknown(long id) {
        return Problem.notFound("user", id);
    }
}
