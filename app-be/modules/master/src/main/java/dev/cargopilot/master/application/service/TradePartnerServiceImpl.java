package dev.cargopilot.master.application.service;

import dev.cargopilot.common.history.ChangeResponse;
import dev.cargopilot.common.history.History;
import dev.cargopilot.common.paging.PageQuery;
import dev.cargopilot.common.paging.PageResult;
import dev.cargopilot.common.saving.Saves;
import dev.cargopilot.common.settings.CompanySettings;
import dev.cargopilot.master.api.PartnerLookup;
import dev.cargopilot.master.api.PartnerRef;
import dev.cargopilot.master.application.dto.PartnerFilter;
import dev.cargopilot.master.application.dto.PartnerRequest;
import dev.cargopilot.master.application.dto.PartnerResponse;
import dev.cargopilot.master.application.mapper.TradePartnerMapper;
import dev.cargopilot.master.application.port.in.TradePartnerService;
import dev.cargopilot.master.application.port.out.TradePartnerStore;
import dev.cargopilot.master.domain.model.TradePartner;
import java.util.Collection;
import java.util.Map;
import java.util.Optional;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Read-only unless a method says otherwise: forgetting it on a write fails at once instead of going unnoticed. */
@Service
@Transactional(readOnly = true)
class TradePartnerServiceImpl implements TradePartnerService, PartnerLookup {
    private static final Sort BY_CODE = Sort.by("code");

    private final TradePartnerStore partners;
    private final TradePartnerMapper mapper;
    private final History history;
    private final CompanySettings settings;
    private final Saves saves;
    private final TradePartnerSave steps;

    TradePartnerServiceImpl(TradePartnerStore partners, TradePartnerMapper mapper, History history, CompanySettings settings, Saves saves,
            TradePartnerSave steps) {
        this.partners = partners;
        this.mapper = mapper;
        this.history = history;
        this.settings = settings;
        this.saves = saves;
        this.steps = steps;
    }

    @Override
    public PageResult<PartnerResponse> list(PageQuery asked, PartnerFilter filter) {
        var query = asked.orSize(() -> settings.pageSize("MDM_CMP_PTN"));
        return PageResult.of(query, partners.search(query.like(), filter.partnerGroup(), query.toPageable(BY_CODE)), mapper::toResponse);
    }

    @Override
    public PartnerResponse get(long id) {
        return mapper.toResponse(existing(id));
    }

    @Override
    public PageResult<ChangeResponse> history(long id, PageQuery query) {
        return history.changesOf(TradePartner.class, existing(id).getId(), query);
    }

    @Override
    @Transactional
    public PartnerResponse create(PartnerRequest body) {
        return mapper.toResponse(saves.create(steps, body));
    }

    @Override
    @Transactional
    public PartnerResponse update(long id, PartnerRequest body) {
        return mapper.toResponse(saves.change(steps, id, body.version(), body));
    }

    @Override
    public Optional<PartnerRef> find(long id) {
        return partners.findById(id).map(mapper::toRef);
    }

    @Override
    public PageResult<PartnerRef> choices(PageQuery query) {
        return PageResult.of(query, partners.searchActive(query.like(), query.toPageable(BY_CODE)), mapper::toRef);
    }

    @Override
    public Map<Long, PartnerRef> findAll(Collection<Long> ids) {
        return partners.findAllById(ids).stream().map(mapper::toRef)
                .collect(Collectors.toMap(PartnerRef::id, Function.identity()));
    }

    private TradePartner existing(long id) {
        return steps.find(id);
    }
}
