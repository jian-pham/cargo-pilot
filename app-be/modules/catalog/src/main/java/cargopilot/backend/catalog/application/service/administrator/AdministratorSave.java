package cargopilot.backend.catalog.application.service.administrator;

import cargopilot.backend.catalog.application.dto.administrator.ChangedAdministrator;
import cargopilot.backend.catalog.application.dto.administrator.NewAdministrator;
import cargopilot.backend.catalog.application.dto.administrator.PasswordLinkResponse;
import cargopilot.backend.catalog.application.port.out.SystemAccountStore;
import cargopilot.backend.catalog.application.service.audit.AuditTrail;
import cargopilot.backend.catalog.domain.error.CatalogError;
import cargopilot.backend.catalog.domain.model.AuditAction;
import cargopilot.backend.catalog.domain.model.SystemAccount;
import cargopilot.backend.catalog.domain.model.SystemRefreshToken;
import cargopilot.backend.common.error.CommonError;
import cargopilot.backend.common.error.Problem;
import cargopilot.backend.common.mapping.TextCleaner;
import cargopilot.backend.common.saving.step.Saving;
import cargopilot.backend.common.saving.table.SavingTable;
import cargopilot.backend.common.saving.table.TableSteps;
import cargopilot.backend.common.signin.SignIn;
import java.util.ArrayList;
import java.util.Collection;
import java.util.List;
import java.util.Objects;
import java.util.Set;
import java.util.function.Function;

/**
 * Made for one call, because it asks who calls and answers the links of new administrators. The service holds the lock of all active
 * accounts before it.
 */
class AdministratorSave implements TableSteps<NewAdministrator, ChangedAdministrator, SystemAccount> {
    private static final String ACTIVE = "active";

    private final SystemAccountStore accounts;
    private final SignIn<SystemAccount, SystemRefreshToken> signIn;
    private final AuditTrail audit;
    private final Function<SystemAccount, PasswordLinkResponse> makeLink;
    private final String caller;
    private final int active;
    private final boolean alone;
    private final List<PasswordLinkResponse> links = new ArrayList<>();

    /**
     * @param active how many can sign in before this save
     * @param alone one administrator and no table, so what is refused is the whole answer and not said at a cell
     */
    AdministratorSave(SystemAccountStore accounts, SignIn<SystemAccount, SystemRefreshToken> signIn, AuditTrail audit,
            Function<SystemAccount, PasswordLinkResponse> makeLink, String caller, int active, boolean alone) {
        this.accounts = accounts;
        this.signIn = signIn;
        this.audit = audit;
        this.makeLink = makeLink;
        this.caller = caller;
        this.active = active;
        this.alone = alone;
    }

    /** Of those who were added, in their order. */
    List<PasswordLinkResponse> links() {
        return links;
    }

    boolean hasActive() {
        return active > 0;
    }

    @Override
    public String name() {
        return "administrator";
    }

    @Override
    public SystemAccountStore repository() {
        return accounts;
    }

    @Override
    public SystemAccount find(long id) {
        return accounts.findForUpdate(id).orElseThrow(() -> Problem.notFound(name(), id));
    }

    /** In one order, so that two tables cannot block each other. */
    @Override
    public Collection<SystemAccount> findAll(Set<Long> ids) {
        return ids.stream().filter(Objects::nonNull).sorted().flatMap(id -> accounts.findForUpdate(id).stream()).toList();
    }

    @Override
    public Object remember(SystemAccount account) {
        return AdministratorFacts.of(account);
    }

    @Override
    public SystemAccount create(NewAdministrator body) {
        return new SystemAccount(body.loginId(), TextCleaner.clean(body.displayName()));
    }

    @Override
    public void change(SystemAccount account, ChangedAdministrator body) {
        if (alone && account.isActive() && !body.active()) {
            requireMayStop(account);
        }
        account.change(TextCleaner.clean(body.displayName()), body.active());
    }

    /** Somebody who becomes active with this save does not count: they may never have chosen a password. */
    @Override
    public void checkTable(SavingTable<NewAdministrator, ChangedAdministrator, SystemAccount> table) {
        table.requireFree("loginId", NewAdministrator::loginId, accounts.findLoginIds(table.added().stream().map(row -> row.sent().loginId()).toList()));
        var stopped = table.changed().stream().map(SavingTable.Row::saving).filter(saving -> saving.record() != null && stops(saving)).toList();
        stopped.stream().filter(this::isCaller).forEach(saving -> saving.wrong(ACTIVE, CatalogError.OWN_ACCOUNT.code()));
        var others = stopped.stream().filter(saving -> !isCaller(saving)).toList();
        if (others.size() >= active) {
            others.forEach(saving -> saving.wrong(ACTIVE, CommonError.LAST_ADMINISTRATOR.code()));
        }
    }

    /** What {@link #checkTable} says at the rows, for one administrator alone. */
    private void requireMayStop(SystemAccount account) {
        if (account.getLoginId().equals(caller)) {
            throw Problem.of(CatalogError.OWN_ACCOUNT, "nobody makes their own account inactive");
        }
        if (active == 1) {
            throw Problem.of(CommonError.LAST_ADMINISTRATOR, account.getLoginId() + " is the last active administrator");
        }
    }

    /** The link of a new administrator is a change of the record too. */
    @Override
    public void writeLines(Saving<SystemAccount> saving) {
        if (saving.added()) {
            links.add(makeLink.apply(saving.record()));
        }
    }

    @Override
    public void after(Saving<SystemAccount> saving) {
        if (!saving.added() && stops(saving)) {
            signIn.endAll(saving.record());
        }
        audit.add(saving.added() ? AuditAction.CREATE_ADMINISTRATOR : AuditAction.CHANGE_ADMINISTRATOR, null,
                saving.stored(AdministratorFacts.class), AdministratorFacts.of(saving.record()));
    }

    private boolean isCaller(Saving<SystemAccount> saving) {
        return saving.record().getLoginId().equals(caller);
    }

    private static boolean stops(Saving<SystemAccount> saving) {
        return saving.stored(AdministratorFacts.class).active() && !saving.record().isActive();
    }
}
