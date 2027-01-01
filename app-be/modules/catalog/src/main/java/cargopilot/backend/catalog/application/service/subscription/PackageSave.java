package cargopilot.backend.catalog.application.service.subscription;

import cargopilot.backend.catalog.application.dto.subscription.ChangedPackage;
import cargopilot.backend.catalog.application.dto.subscription.NewPackage;
import cargopilot.backend.catalog.application.port.out.SubscriptionPackageStore;
import cargopilot.backend.catalog.application.service.audit.AuditTrail;
import cargopilot.backend.catalog.domain.model.AuditAction;
import cargopilot.backend.catalog.domain.model.Program;
import cargopilot.backend.catalog.domain.model.SubscriptionPackage;
import cargopilot.backend.common.error.FieldError;
import cargopilot.backend.common.error.Problem;
import cargopilot.backend.common.mapping.TextCleaner;
import cargopilot.backend.common.saving.step.Saving;
import cargopilot.backend.common.saving.table.SavingTable;
import cargopilot.backend.common.saving.table.TableSteps;
import java.util.List;
import java.util.Map;
import java.util.Set;

/** Made for one call, with the programs that its packages name: one query for all rows. */
class PackageSave implements TableSteps<NewPackage, ChangedPackage, SubscriptionPackage> {
    private final SubscriptionPackageStore packages;
    private final AuditTrail audit;
    private final Map<String, Program> sold;

    /** @param sold by code. Only what is sold: every company has the other programs already */
    PackageSave(SubscriptionPackageStore packages, AuditTrail audit, Map<String, Program> sold) {
        this.packages = packages;
        this.audit = audit;
        this.sold = sold;
    }

    @Override
    public String name() {
        return "package";
    }

    @Override
    public SubscriptionPackageStore repository() {
        return packages;
    }

    @Override
    public Object remember(SubscriptionPackage stored) {
        return PackageFacts.of(stored);
    }

    @Override
    public SubscriptionPackage create(NewPackage body) {
        return new SubscriptionPackage(body.code(), TextCleaner.clean(body.name()), body.maxUsers(), known(body.programs()));
    }

    @Override
    public void change(SubscriptionPackage stored, ChangedPackage body) {
        stored.change(TextCleaner.clean(body.name()), body.maxUsers(), known(body.programs()));
    }

    @Override
    public void checkTable(SavingTable<NewPackage, ChangedPackage, SubscriptionPackage> table) {
        table.requireFree("code", NewPackage::code, packages.findCodes(table.added().stream().map(row -> row.sent().code()).toList()));
    }

    @Override
    public void after(Saving<SubscriptionPackage> saving) {
        audit.add(saving.added() ? AuditAction.CREATE_PACKAGE : AuditAction.CHANGE_PACKAGE, null, saving.stored(PackageFacts.class),
                PackageFacts.of(saving.record()));
    }

    private List<Program> known(Set<String> codes) {
        if (!sold.keySet().containsAll(codes)) {
            throw Problem.field("programs", FieldError.INVALID);
        }
        return codes.stream().map(sold::get).toList();
    }
}
