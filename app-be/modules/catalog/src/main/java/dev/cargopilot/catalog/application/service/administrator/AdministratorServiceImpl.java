package dev.cargopilot.catalog.application.service.administrator;

import dev.cargopilot.catalog.application.dto.administrator.AdministratorChange;
import dev.cargopilot.catalog.application.dto.administrator.AdministratorChanges;
import dev.cargopilot.catalog.application.dto.administrator.AdministratorCreated;
import dev.cargopilot.catalog.application.dto.administrator.AdministratorResponse;
import dev.cargopilot.catalog.application.dto.administrator.AdministratorsSaved;
import dev.cargopilot.catalog.application.dto.administrator.ChangedAdministrator;
import dev.cargopilot.catalog.application.dto.administrator.NewAdministrator;
import dev.cargopilot.catalog.application.dto.administrator.PasswordLinkResponse;
import dev.cargopilot.catalog.application.mapper.AdministratorMapper;
import dev.cargopilot.catalog.application.port.in.AdministratorService;
import dev.cargopilot.catalog.application.port.out.SystemAccountStore;
import dev.cargopilot.catalog.application.service.audit.AuditTrail;
import dev.cargopilot.catalog.config.CatalogDatabase;
import dev.cargopilot.catalog.domain.model.AuditAction;
import dev.cargopilot.catalog.domain.model.SystemAccount;
import dev.cargopilot.catalog.domain.model.SystemRefreshToken;
import dev.cargopilot.common.error.Problem;
import dev.cargopilot.common.paging.PageQuery;
import dev.cargopilot.common.paging.PageResult;
import dev.cargopilot.common.saving.Saves;
import dev.cargopilot.common.saving.TableChanges;
import dev.cargopilot.common.signin.PasswordLinks;
import dev.cargopilot.common.signin.SignIn;
import dev.cargopilot.common.time.TimeMapper;
import java.time.Instant;
import java.util.stream.IntStream;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Each change is all or nothing: when the sessions of somebody cannot be ended, nothing has changed. */
@Service
@Transactional(transactionManager = CatalogDatabase.TRANSACTIONS, readOnly = true)
class AdministratorServiceImpl implements AdministratorService {
    private static final Sort BY_LOGIN = Sort.by("loginId");

    private final SystemAccountStore accounts;
    private final SignIn<SystemAccount, SystemRefreshToken> signIn;
    private final PasswordLinks links;
    private final AuditTrail audit;
    private final AdministratorMapper mapper;
    private final Saves saves;

    AdministratorServiceImpl(SystemAccountStore accounts, SignIn<SystemAccount, SystemRefreshToken> signIn, PasswordLinks links,
            AuditTrail audit, AdministratorMapper mapper, Saves saves) {
        this.accounts = accounts;
        this.signIn = signIn;
        this.links = links;
        this.audit = audit;
        this.mapper = mapper;
        this.saves = saves;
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
    @Transactional(CatalogDatabase.TRANSACTIONS)
    public AdministratorCreated create(NewAdministrator request, String caller) {
        var steps = steps(caller, true);
        return created(saves.create(steps, request), steps.links().getFirst());
    }

    @Override
    @Transactional(CatalogDatabase.TRANSACTIONS)
    public AdministratorResponse change(long id, AdministratorChange request, String caller) {
        return mapper.toResponse(saves.change(steps(caller, true), id, request.version(),
                new ChangedAdministrator(id, request.displayName(), request.active(), request.version())));
    }

    @Override
    @Transactional(CatalogDatabase.TRANSACTIONS)
    public AdministratorsSaved save(AdministratorChanges body, String caller) {
        var steps = steps(caller, false);
        var saved = saves.saveTable(steps, new TableChanges<>(body.added(), body.changed()));
        int added = body.added().size();
        return new AdministratorsSaved(IntStream.range(0, added).mapToObj(i -> created(saved.get(i), steps.links().get(i))).toList(),
                saved.stream().skip(added).map(mapper::toResponse).toList());
    }

    /** Locks the active accounts first, so that two administrators cannot make each other inactive. */
    private AdministratorSave steps(String caller, boolean alone) {
        return new AdministratorSave(accounts, signIn, audit, this::link, caller, accounts.findActiveForUpdate().size(), alone);
    }

    private AdministratorCreated created(SystemAccount account, PasswordLinkResponse link) {
        return new AdministratorCreated(mapper.toResponse(account), link.link(), link.expiresAt());
    }

    @Override
    @Transactional(CatalogDatabase.TRANSACTIONS)
    public PasswordLinkResponse makeLink(long id) {
        var account = existing(id);
        audit.add(AuditAction.ADMINISTRATOR_PASSWORD_LINK, null, null, AdministratorFacts.of(account));
        return link(account);
    }

    @Override
    @Transactional(CatalogDatabase.TRANSACTIONS)
    public PasswordLinkResponse letIn(String loginId) {
        var known = accounts.findByLoginId(loginId).orElse(null);
        if (known != null) {
            if (!known.isActive()) {
                throw new IllegalStateException(loginId + " is inactive. Another administrator can make them active");
            }
            return makeLink(known.getId());
        }
        var steps = steps(null, true);
        if (steps.hasActive()) {
            throw new IllegalStateException("an active administrator exists, and only they can add " + loginId);
        }
        saves.create(steps, new NewAdministrator(loginId, loginId));
        return steps.links().getFirst();
    }

    private PasswordLinkResponse link(SystemAccount account) {
        Instant until = Instant.now().plus(links.ttl());
        return new PasswordLinkResponse(links.ofSystem(signIn.makeLink(account, until)), TimeMapper.toUserTime(until));
    }

    private SystemAccount existing(long id) {
        return accounts.findForUpdate(id).orElseThrow(() -> Problem.notFound("administrator", id));
    }
}
