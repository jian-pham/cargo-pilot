package dev.cargopilot.catalog.service.impl;

import dev.cargopilot.catalog.config.CatalogCopy;
import dev.cargopilot.catalog.constant.AuditAction;
import dev.cargopilot.catalog.constant.CatalogDatabase;
import dev.cargopilot.catalog.dto.NewPackage;
import dev.cargopilot.catalog.dto.PackageChange;
import dev.cargopilot.catalog.dto.PackageResponse;
import dev.cargopilot.catalog.dto.SoldProgramResponse;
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
import java.util.List;
import java.util.Set;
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
    public List<SoldProgramResponse> programs() {
        return programs.findAllByOrderByName().stream().map(mapper::toResponse).toList();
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
        var created = packages.saveAndFlush(new SubscriptionPackage(body.code(), TextCleaner.clean(body.name()), body.maxUsers(), known(body.programs())));
        audit.add(AuditAction.CREATE_PACKAGE, null, null, AuditTrail.PackageFacts.of(created));
        return answer(created);
    }

    @Override
    @Transactional(CatalogDatabase.TRANSACTIONS)
    public PackageResponse update(long id, PackageChange body) {
        var changed = existing(id);
        Problem.checkVersion(body.version(), changed.getVersion());
        var before = AuditTrail.PackageFacts.of(changed);
        changed.change(TextCleaner.clean(body.name()), body.maxUsers(), known(body.programs()));
        copy.loadAfterCommit();
        audit.add(AuditAction.CHANGE_PACKAGE, null, before, AuditTrail.PackageFacts.of(changed));
        // Flushed here so that the answer carries the new version.
        packages.flush();
        return answer(changed);
    }

    private List<Program> known(Set<String> codes) {
        var found = programs.findByCodeIn(codes);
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
