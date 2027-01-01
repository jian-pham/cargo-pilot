package cargopilot.backend.catalog.application.service.subscription;

import cargopilot.backend.catalog.application.dto.subscription.ChangedPackage;
import cargopilot.backend.catalog.application.dto.subscription.NewPackage;
import cargopilot.backend.catalog.application.dto.subscription.PackageChange;
import cargopilot.backend.catalog.application.dto.subscription.PackageChanges;
import cargopilot.backend.catalog.application.dto.subscription.PackageResponse;
import cargopilot.backend.catalog.application.mapper.PackageMapper;
import cargopilot.backend.catalog.application.port.in.PackageService;
import cargopilot.backend.catalog.application.port.out.SoldProgramStore;
import cargopilot.backend.catalog.application.port.out.SubscriptionPackageStore;
import cargopilot.backend.catalog.application.service.audit.AuditTrail;
import cargopilot.backend.catalog.application.service.copy.CatalogReload;
import cargopilot.backend.catalog.config.CatalogDatabase;
import cargopilot.backend.catalog.domain.model.Program;
import cargopilot.backend.catalog.domain.model.SubscriptionPackage;
import cargopilot.backend.common.error.Problem;
import cargopilot.backend.common.paging.PageQuery;
import cargopilot.backend.common.paging.PageResult;
import cargopilot.backend.common.saving.RecordGate;
import cargopilot.backend.common.saving.table.TableChanges;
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
    private final RecordGate gate;

    PackageServiceImpl(SubscriptionPackageStore packages, SoldProgramStore programs, SubscriptionsToday today, AuditTrail audit,
            PackageMapper mapper, CatalogReload reload, RecordGate gate) {
        this.packages = packages;
        this.programs = programs;
        this.today = today;
        this.audit = audit;
        this.mapper = mapper;
        this.reload = reload;
        this.gate = gate;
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
        return answer(gate.create(steps(Stream.of(body.programs())), body));
    }

    @Override
    @Transactional(CatalogDatabase.TRANSACTIONS)
    public PackageResponse update(long id, PackageChange body) {
        var changed = gate.update(steps(Stream.of(body.programs())), id, body.version(),
                new ChangedPackage(id, body.name(), body.maxUsers(), body.programs(), body.version()));
        reload.loadAfterCommit();
        return answer(changed);
    }

    @Override
    @Transactional(CatalogDatabase.TRANSACTIONS)
    public List<PackageResponse> save(PackageChanges body) {
        var steps = steps(Stream.concat(body.added().stream().map(NewPackage::programs), body.changed().stream().map(ChangedPackage::programs)));
        var saved = gate.saveTable(steps, new TableChanges<>(body.added(), body.changed()));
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
