package dev.cargopilot.catalog.service.impl;

import dev.cargopilot.catalog.constant.AuditAction;
import dev.cargopilot.catalog.constant.CatalogError;
import dev.cargopilot.catalog.dto.AdministratorChange;
import dev.cargopilot.catalog.dto.AdministratorChanges;
import dev.cargopilot.catalog.dto.AdministratorCreated;
import dev.cargopilot.catalog.dto.AdministratorResponse;
import dev.cargopilot.catalog.dto.AdministratorsSaved;
import dev.cargopilot.catalog.dto.ChangedAdministrator;
import dev.cargopilot.catalog.dto.NewAdministrator;
import dev.cargopilot.catalog.dto.PasswordLinkResponse;
import dev.cargopilot.catalog.entity.SystemAccount;
import dev.cargopilot.catalog.entity.SystemRefreshToken;
import dev.cargopilot.catalog.mapper.AdministratorMapper;
import dev.cargopilot.catalog.repository.SystemAccountRepository;
import dev.cargopilot.catalog.service.AdministratorService;
import dev.cargopilot.common.error.CommonError;
import dev.cargopilot.common.error.FieldError;
import dev.cargopilot.common.error.Problem;
import dev.cargopilot.common.mapping.TextCleaner;
import dev.cargopilot.common.paging.PageQuery;
import dev.cargopilot.common.paging.PageResult;
import dev.cargopilot.common.signin.PasswordLinks;
import dev.cargopilot.common.signin.SignIn;
import dev.cargopilot.common.time.TimeMapper;
import java.time.Instant;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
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
        return change(account, request.displayName(), request.active());
    }

    @Override
    @Transactional(CATALOG)
    public AdministratorsSaved save(AdministratorChanges body, String caller) {
        var active = accounts.findActiveForUpdate();
        var known = new HashMap<Long, SystemAccount>();
        // In one order, so that two tables cannot block each other.
        body.changed().stream().map(ChangedAdministrator::id).distinct().sorted()
                .forEach(id -> accounts.findForUpdate(id).ifPresent(account -> known.put(id, account)));
        check(body, known, active.size(), caller);
        var added = body.added().stream().map(this::create).toList();
        var changed = body.changed().stream().map(row -> change(known.get(row.id()), row.displayName(), row.active())).toList();
        return new AdministratorsSaved(added, changed);
    }

    /** Before anything is written, so that one answer names every row that is wrong. */
    private void check(AdministratorChanges body, Map<Long, SystemAccount> known, int active, String caller) {
        var wrong = new ArrayList<FieldError>();
        var used = new HashSet<>(accounts.findLoginIds(body.added().stream().map(NewAdministrator::loginId).toList()));
        for (int i = 0; i < body.added().size(); i++) {
            if (!used.add(body.added().get(i).loginId())) {
                wrong.add(FieldError.of("added[" + i + "].loginId", FieldError.IN_USE));
            }
        }
        var stale = new ArrayList<FieldError>();
        var seen = new HashSet<Long>();
        var stopped = new ArrayList<String>();
        for (int i = 0; i < body.changed().size(); i++) {
            var row = body.changed().get(i);
            var account = known.get(row.id());
            if (account == null || !seen.add(row.id())) {
                wrong.add(FieldError.of("changed[" + i + "].id", FieldError.INVALID));
            } else if (account.getVersion() != row.version()) {
                stale.add(FieldError.of("changed[" + i + "].version", FieldError.STALE));
            } else if (account.isActive() && !row.active()) {
                String field = "changed[" + i + "].active";
                if (account.getLoginId().equals(caller)) {
                    wrong.add(FieldError.of(field, CatalogError.OWN_ACCOUNT.code()));
                } else {
                    stopped.add(field);
                }
            }
        }
        // Somebody who becomes active with this save does not count: they may never have chosen a password.
        if (stopped.size() >= active) {
            stopped.forEach(field -> wrong.add(FieldError.of(field, CommonError.LAST_ADMINISTRATOR.code())));
        }
        if (!wrong.isEmpty()) {
            throw Problem.fields(wrong);
        }
        if (!stale.isEmpty()) {
            throw Problem.stale(stale);
        }
    }

    private AdministratorResponse change(SystemAccount account, String displayName, boolean active) {
        if (account.isActive() && !active) {
            signIn.endAll(account);
        }
        var before = AuditTrail.Administrator.of(account);
        account.change(TextCleaner.clean(displayName), active);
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
