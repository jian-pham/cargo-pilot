package dev.cargopilot.catalog.service.impl;

import dev.cargopilot.catalog.config.CatalogCopy;
import dev.cargopilot.catalog.constant.AuditAction;
import dev.cargopilot.catalog.constant.CatalogDatabase;
import dev.cargopilot.catalog.dto.ChangedPackage;
import dev.cargopilot.catalog.dto.NewPackage;
import dev.cargopilot.catalog.dto.PackageChange;
import dev.cargopilot.catalog.dto.PackageChanges;
import dev.cargopilot.catalog.dto.PackageResponse;
import dev.cargopilot.catalog.entity.Program;
import dev.cargopilot.catalog.entity.SubscriptionPackage;
import dev.cargopilot.catalog.mapper.PackageMapper;
import dev.cargopilot.catalog.repository.SoldProgramRepository;
import dev.cargopilot.catalog.repository.SubscriptionPackageRepository;
import dev.cargopilot.catalog.service.PackageService;
import dev.cargopilot.common.error.FieldError;
import dev.cargopilot.common.error.Problem;
import dev.cargopilot.common.mapping.TextCleaner;
import dev.cargopilot.common.paging.PageQuery;
import dev.cargopilot.common.paging.PageResult;
import java.util.ArrayList;
import java.util.Collection;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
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

    private final SubscriptionPackageRepository packages;
    private final SoldProgramRepository programs;
    private final SubscriptionsToday today;
    private final AuditTrail audit;
    private final PackageMapper mapper;
    private final CatalogCopy copy;

    PackageServiceImpl(SubscriptionPackageRepository packages, SoldProgramRepository programs, SubscriptionsToday today, AuditTrail audit,
            PackageMapper mapper, CatalogCopy copy) {
        this.packages = packages;
        this.programs = programs;
        this.today = today;
        this.audit = audit;
        this.mapper = mapper;
        this.copy = copy;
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
        return answer(add(body, known(body.programs())));
    }

    @Override
    @Transactional(CatalogDatabase.TRANSACTIONS)
    public PackageResponse update(long id, PackageChange body) {
        var changed = existing(id);
        Problem.checkVersion(body.version(), changed.getVersion());
        change(changed, body.name(), body.maxUsers(), known(body.programs()));
        copy.loadAfterCommit();
        // Flushed here so that the answer carries the new version.
        packages.flush();
        return answer(changed);
    }

    @Override
    @Transactional(CatalogDatabase.TRANSACTIONS)
    public List<PackageResponse> save(PackageChanges body) {
        var known = packages.findAllById(body.changed().stream().map(ChangedPackage::id).toList()).stream()
                .collect(Collectors.toMap(SubscriptionPackage::getId, Function.identity()));
        var codes = Stream.concat(body.added().stream().map(NewPackage::programs), body.changed().stream().map(ChangedPackage::programs))
                .flatMap(Set::stream).collect(Collectors.toSet());
        var sold = programs.findByCodeInAndSoldTrue(codes).stream().collect(Collectors.toMap(Program::getCode, Function.identity()));
        check(body, known, sold.keySet());
        var saved = new ArrayList<SubscriptionPackage>();
        body.added().forEach(row -> saved.add(add(row, of(sold, row.programs()))));
        for (ChangedPackage row : body.changed()) {
            var changed = known.get(row.id());
            change(changed, row.name(), row.maxUsers(), of(sold, row.programs()));
            saved.add(changed);
        }
        if (!body.changed().isEmpty()) {
            copy.loadAfterCommit();
        }
        // Flushed here so that the answer carries the new versions.
        packages.flush();
        var counts = today.countByPackage(saved.stream().map(SubscriptionPackage::getId).toList());
        return saved.stream().map(one -> mapper.toResponse(one, counts.getOrDefault(one.getId(), 0L))).toList();
    }

    /** Before anything is written, so that one answer names every row that is wrong. */
    private void check(PackageChanges body, Map<Long, SubscriptionPackage> known, Set<String> sold) {
        var wrong = new ArrayList<FieldError>();
        var used = new HashSet<>(packages.findCodes(body.added().stream().map(NewPackage::code).toList()));
        for (int i = 0; i < body.added().size(); i++) {
            var row = body.added().get(i);
            if (!used.add(row.code())) {
                wrong.add(FieldError.of("added[" + i + "].code", FieldError.IN_USE));
            }
            if (!sold.containsAll(row.programs())) {
                wrong.add(FieldError.of("added[" + i + "].programs", FieldError.INVALID));
            }
        }
        var stale = new ArrayList<FieldError>();
        var seen = new HashSet<Long>();
        for (int i = 0; i < body.changed().size(); i++) {
            var row = body.changed().get(i);
            var current = known.get(row.id());
            if (current == null || !seen.add(row.id())) {
                wrong.add(FieldError.of("changed[" + i + "].id", FieldError.INVALID));
            } else if (current.getVersion() != row.version()) {
                stale.add(FieldError.of("changed[" + i + "].version", FieldError.STALE));
            }
            if (!sold.containsAll(row.programs())) {
                wrong.add(FieldError.of("changed[" + i + "].programs", FieldError.INVALID));
            }
        }
        if (!wrong.isEmpty()) {
            throw Problem.fields(wrong);
        }
        if (!stale.isEmpty()) {
            throw Problem.stale(stale);
        }
    }

    private SubscriptionPackage add(NewPackage body, Collection<Program> programs) {
        var created = packages.saveAndFlush(new SubscriptionPackage(body.code(), TextCleaner.clean(body.name()), body.maxUsers(), programs));
        audit.add(AuditAction.CREATE_PACKAGE, null, null, AuditTrail.PackageFacts.of(created));
        return created;
    }

    private void change(SubscriptionPackage changed, String name, int maxUsers, Collection<Program> programs) {
        var before = AuditTrail.PackageFacts.of(changed);
        changed.change(TextCleaner.clean(name), maxUsers, programs);
        audit.add(AuditAction.CHANGE_PACKAGE, null, before, AuditTrail.PackageFacts.of(changed));
    }

    private static List<Program> of(Map<String, Program> sold, Set<String> codes) {
        return codes.stream().map(sold::get).toList();
    }

    /** Only what is sold: every company has the other programs already. */
    private List<Program> known(Set<String> codes) {
        var found = programs.findByCodeInAndSoldTrue(codes);
        if (found.size() != codes.size()) {
            throw Problem.field("programs", FieldError.INVALID);
        }
        return found;
    }

    private PackageResponse answer(SubscriptionPackage found) {
        return mapper.toResponse(found, today.countByPackage(List.of(found.getId())).getOrDefault(found.getId(), 0L));
    }

    private SubscriptionPackage existing(long id) {
        return packages.findById(id).orElseThrow(() -> Problem.notFound("package", id));
    }
}
