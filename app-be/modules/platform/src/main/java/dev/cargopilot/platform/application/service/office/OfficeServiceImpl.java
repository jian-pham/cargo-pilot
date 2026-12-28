package dev.cargopilot.platform.application.service.office;

import dev.cargopilot.common.error.Problem;
import dev.cargopilot.common.history.ChangeResponse;
import dev.cargopilot.common.history.History;
import dev.cargopilot.common.paging.PageQuery;
import dev.cargopilot.common.paging.PageResult;
import dev.cargopilot.common.saving.Saves;
import dev.cargopilot.common.security.PackageCheck;
import dev.cargopilot.common.settings.CompanySettings;
import dev.cargopilot.common.web.RequestContext;
import dev.cargopilot.platform.application.dto.office.NewOffice;
import dev.cargopilot.platform.application.dto.office.OfficeChange;
import dev.cargopilot.platform.application.dto.office.OfficeDetailResponse;
import dev.cargopilot.platform.application.dto.office.OfficeUse;
import dev.cargopilot.platform.application.mapper.OfficeMapper;
import dev.cargopilot.platform.application.port.in.OfficeService;
import dev.cargopilot.platform.application.port.out.AppUserStore;
import dev.cargopilot.platform.application.port.out.OfficeStore;
import dev.cargopilot.platform.domain.model.Office;
import java.util.stream.Collectors;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
class OfficeServiceImpl implements OfficeService {
    private static final Sort BY_CODE = Sort.by("code");

    private final OfficeStore offices;
    private final AppUserStore users;
    private final PackageCheck packages;
    private final OfficeMapper mapper;
    private final History history;
    private final CompanySettings settings;
    private final Saves saves;
    private final OfficeSave steps;

    OfficeServiceImpl(OfficeStore offices, AppUserStore users, PackageCheck packages, OfficeMapper mapper, History history,
            CompanySettings settings, Saves saves, OfficeSave steps) {
        this.offices = offices;
        this.users = users;
        this.packages = packages;
        this.mapper = mapper;
        this.history = history;
        this.settings = settings;
        this.saves = saves;
        this.steps = steps;
    }

    @Override
    public PageResult<OfficeDetailResponse> list(PageQuery asked) {
        var query = asked.orSize(() -> settings.pageSize("ADM_ORG_OFC"));
        var found = offices.search(query.like(), query.toPageable(BY_CODE));
        var used = users.countActiveByOffice(found.map(Office::getCode).getContent()).stream().collect(Collectors.toMap(OfficeUse::office, OfficeUse::users));
        return PageResult.of(query, found, office -> mapper.toDetail(office, used.getOrDefault(office.getCode(), 0L)));
    }

    @Override
    public OfficeDetailResponse get(long id) {
        return answer(offices.findById(id).orElseThrow(() -> unknown(id)));
    }

    @Override
    public PageResult<ChangeResponse> history(long id, PageQuery query) {
        return history.changesOf(Office.class, offices.findById(id).orElseThrow(() -> unknown(id)).getId(), query);
    }

    @Override
    @Transactional
    public OfficeDetailResponse create(NewOffice body, RequestContext caller) {
        packages.requireSaving(caller.tenant());
        return answer(saves.create(steps, body));
    }

    @Override
    @Transactional
    public OfficeDetailResponse change(long id, OfficeChange body, RequestContext caller) {
        packages.requireSaving(caller.tenant());
        return answer(saves.change(steps, id, body.version(), body));
    }

    private OfficeDetailResponse answer(Office office) {
        return mapper.toDetail(office, users.countByOfficeCodeAndActiveTrue(office.getCode()));
    }

    private static Problem unknown(long id) {
        return Problem.notFound("office", id);
    }
}
