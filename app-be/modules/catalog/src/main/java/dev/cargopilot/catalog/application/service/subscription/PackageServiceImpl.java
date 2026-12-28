package dev.cargopilot.catalog.application.service.subscription;

import dev.cargopilot.catalog.application.dto.subscription.ChangedPackage;
import dev.cargopilot.catalog.application.dto.subscription.NewPackage;
import dev.cargopilot.catalog.application.dto.subscription.PackageChange;
import dev.cargopilot.catalog.application.dto.subscription.PackageChanges;
import dev.cargopilot.catalog.application.dto.subscription.PackageResponse;
import dev.cargopilot.catalog.application.mapper.PackageMapper;
import dev.cargopilot.catalog.application.port.in.PackageService;
import dev.cargopilot.catalog.application.port.out.SoldProgramStore;
import dev.cargopilot.catalog.application.port.out.SubscriptionPackageStore;
import dev.cargopilot.catalog.application.service.audit.AuditTrail;
import dev.cargopilot.catalog.application.service.copy.CatalogReload;
import dev.cargopilot.catalog.config.CatalogDatabase;
import dev.cargopilot.catalog.domain.model.Program;
import dev.cargopilot.catalog.domain.model.SubscriptionPackage;
import dev.cargopilot.common.error.Problem;
import dev.cargopilot.common.paging.PageQuery;
import dev.cargopilot.common.paging.PageResult;
import dev.cargopilot.common.saving.Saves;
import dev.cargopilot.common.saving.TableChanges;
import java.util.List;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;
import java.util.stream.Stream;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(transactionManager = CatalogDatabase.TRANSACTIONS, readOnly = true)
class PackageServiceImpl implements PackageService {
    private static final Sort BY_CODE = Sort.by("code");

    private final SubscriptionPackageStore packages;
    private final SoldProgramStore programs;
    private final SubscriptionsToday today;
    private final AuditTrail audit;
    private final PackageMapper mapper;
    private final CatalogReload reload;
    private final Saves saves;

    PackageServiceImpl(SubscriptionPackageStore packages, SoldProgramStore programs, SubscriptionsToday today, AuditTrail audit,
            PackageMapper mapper, CatalogReload reload, Saves saves) {
        this.packages = packages;
        this.programs = programs;
        this.today = today;
        this.audit = audit;
        this.mapper = mapper;
        this.reload = reload;
        this.saves = saves;
    }

    @Override
    public PageResult<PackageResponse> list(PageQuery query) {
        var found = packages.search(query.like(), query.toPageable(BY_CODE));
        var counts = today.countByPackage(found.map(SubscriptionPackage::getId).getContent());
        return PageResult.of(query, found, p -> mapper.toResponse(p, counts.getOrDefault(p.getId(), 0L)));
    }

    @Override
    public PackageResponse get(long id) {
        return answer(existing(id));
    }

    @Override
    @Transactional(CatalogDatabase.TRANSACTIONS)
    public PackageResponse create(NewPackage body) {
        return answer(saves.create(steps(Stream.of(body.programs())), body));
    }

    @Override
    @Transactional(CatalogDatabase.TRANSACTIONS)
    public PackageResponse update(long id, PackageChange body) {
        var changed = saves.change(steps(Stream.of(body.programs())), id, body.version(),
                new ChangedPackage(id, body.name(), body.maxUsers(), body.programs(), body.version()));
        reload.loadAfterCommit();
        return answer(changed);
    }

    @Override
    @Transactional(CatalogDatabase.TRANSACTIONS)
    public List<PackageResponse> save(PackageChanges body) {
        var steps = steps(Stream.concat(body.added().stream().map(NewPackage::programs), body.changed().stream().map(ChangedPackage::programs)));
        var saved = saves.saveTable(steps, new TableChanges<>(body.added(), body.changed()));
        // Once for all rows. A new package is in no subscription yet.
        if (!body.changed().isEmpty()) {
            reload.loadAfterCommit();
        }
        var counts = today.countByPackage(saved.stream().map(SubscriptionPackage::getId).toList());
        return saved.stream().map(one -> mapper.toResponse(one, counts.getOrDefault(one.getId(), 0L))).toList();
    }

    private PackageSave steps(Stream<Set<String>> wanted) {
        var codes = wanted.flatMap(Set::stream).collect(Collectors.toSet());
        return new PackageSave(packages, audit, programs.findByCodeInAndSoldTrue(codes).stream().collect(Collectors.toMap(Program::getCode, Function.identity())));
    }

    private PackageResponse answer(SubscriptionPackage found) {
        return mapper.toResponse(found, today.countByPackage(List.of(found.getId())).getOrDefault(found.getId(), 0L));
    }

    private SubscriptionPackage existing(long id) {
        return packages.findById(id).orElseThrow(() -> Problem.notFound("package", id));
    }
}
