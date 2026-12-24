package dev.cargopilot.catalog.service.impl;

import dev.cargopilot.catalog.constant.AuditAction;
import dev.cargopilot.catalog.constant.CatalogError;
import dev.cargopilot.catalog.dto.AdministratorChange;
import dev.cargopilot.catalog.dto.AdministratorCreated;
import dev.cargopilot.catalog.dto.AdministratorResponse;
import dev.cargopilot.catalog.dto.NewAdministrator;
import dev.cargopilot.catalog.dto.PasswordLinkResponse;
import dev.cargopilot.catalog.entity.SystemAccount;
import dev.cargopilot.catalog.entity.SystemRefreshToken;
import dev.cargopilot.catalog.mapper.AdministratorMapper;
import dev.cargopilot.catalog.repository.SystemAccountRepository;
import dev.cargopilot.catalog.service.AdministratorService;
import dev.cargopilot.common.error.CommonError;
import dev.cargopilot.common.error.Problem;
import dev.cargopilot.common.mapping.TextCleaner;
import dev.cargopilot.common.paging.PageQuery;
import dev.cargopilot.common.paging.PageResult;
import dev.cargopilot.common.signin.PasswordLinks;
import dev.cargopilot.common.signin.SignIn;
import dev.cargopilot.common.time.TimeMapper;
import java.time.Instant;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Each change is all or nothing: when the sessions of somebody cannot be ended, nothing has changed. */
@Service
@Transactional(transactionManager = AdministratorServiceImpl.CATALOG, readOnly = true)
class AdministratorServiceImpl implements AdministratorService {
    static final String CATALOG = "catalogTransactionManager";
    private static final Sort BY_LOGIN = Sort.by("loginId");

    private final SystemAccountRepository accounts;
    private final SignIn<SystemAccount, SystemRefreshToken> signIn;
    private final PasswordLinks links;
    private final AuditTrail audit;
    private final AdministratorMapper mapper;

    AdministratorServiceImpl(SystemAccountRepository accounts, SignIn<SystemAccount, SystemRefreshToken> signIn, PasswordLinks links,
            AuditTrail audit, AdministratorMapper mapper) {
        this.accounts = accounts;
        this.signIn = signIn;
        this.links = links;
        this.audit = audit;
        this.mapper = mapper;
    }

    @Override
    public PageResult<AdministratorResponse> list(PageQuery query) {
        return PageResult.of(query, accounts.search(query.like(), query.toPageable(BY_LOGIN)), mapper::toResponse);
    }

    @Override
    public AdministratorResponse get(long id) {
        return accounts.findById(id).map(mapper::toResponse).orElseThrow(() -> Problem.notFound("administrator", id));
    }

    @Override
    @Transactional(CATALOG)
    public AdministratorCreated create(NewAdministrator request) {
        var account = accounts.saveAndFlush(new SystemAccount(request.loginId(), TextCleaner.clean(request.displayName())));
        var link = link(account);
        audit.add(AuditAction.CREATE_ADMINISTRATOR, null, null, AuditTrail.Administrator.of(account));
        // Flushed again, because the link is a change too and the answer carries the version.
        return new AdministratorCreated(mapper.toResponse(accounts.saveAndFlush(account)), link.link(), link.expiresAt());
    }

    @Override
    @Transactional(CATALOG)
    public AdministratorResponse change(long id, AdministratorChange request, String caller) {
        var active = accounts.findActiveForUpdate();
        var account = existing(id);
        Problem.checkVersion(request.version(), account.getVersion());
        boolean stops = account.isActive() && !request.active();
        if (stops && account.getLoginId().equals(caller)) {
            throw Problem.of(CatalogError.OWN_ACCOUNT, "nobody makes their own account inactive");
        }
        if (stops && active.size() == 1) {
            throw Problem.of(CommonError.LAST_ADMINISTRATOR, account.getLoginId() + " is the last active administrator");
        }
        if (stops) {
            signIn.endAll(account);
        }
        var before = AuditTrail.Administrator.of(account);
        account.change(TextCleaner.clean(request.displayName()), request.active());
        audit.add(AuditAction.CHANGE_ADMINISTRATOR, null, before, AuditTrail.Administrator.of(account));
        return mapper.toResponse(accounts.saveAndFlush(account));
    }

    @Override
    @Transactional(CATALOG)
    public PasswordLinkResponse makeLink(long id) {
        var account = existing(id);
        audit.add(AuditAction.ADMINISTRATOR_PASSWORD_LINK, null, null, AuditTrail.Administrator.of(account));
        return link(account);
    }

    private PasswordLinkResponse link(SystemAccount account) {
        Instant until = Instant.now().plus(links.ttl());
        return new PasswordLinkResponse(links.ofSystem(signIn.makeLink(account, until)), TimeMapper.toUserTime(until));
    }

    private SystemAccount existing(long id) {
        return accounts.findForUpdate(id).orElseThrow(() -> Problem.notFound("administrator", id));
    }
}
