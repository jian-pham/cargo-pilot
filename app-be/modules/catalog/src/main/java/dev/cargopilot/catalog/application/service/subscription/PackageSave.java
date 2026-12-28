package dev.cargopilot.catalog.application.service.subscription;

import dev.cargopilot.catalog.application.dto.subscription.ChangedPackage;
import dev.cargopilot.catalog.application.dto.subscription.NewPackage;
import dev.cargopilot.catalog.application.port.out.SubscriptionPackageStore;
import dev.cargopilot.catalog.application.service.audit.AuditTrail;
import dev.cargopilot.catalog.domain.model.AuditAction;
import dev.cargopilot.catalog.domain.model.Program;
import dev.cargopilot.catalog.domain.model.SubscriptionPackage;
import dev.cargopilot.common.error.FieldError;
import dev.cargopilot.common.error.Problem;
import dev.cargopilot.common.mapping.TextCleaner;
import dev.cargopilot.common.saving.Saving;
import dev.cargopilot.common.saving.SavingTable;
import dev.cargopilot.common.saving.TableSteps;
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
        return AuditTrail.PackageFacts.of(stored);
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
        audit.add(saving.added() ? AuditAction.CREATE_PACKAGE : AuditAction.CHANGE_PACKAGE, null, saving.stored(AuditTrail.PackageFacts.class),
                AuditTrail.PackageFacts.of(saving.record()));
    }

    private List<Program> known(Set<String> codes) {
        if (!sold.keySet().containsAll(codes)) {
            throw Problem.field("programs", FieldError.INVALID);
        }
        return codes.stream().map(sold::get).toList();
    }
}
