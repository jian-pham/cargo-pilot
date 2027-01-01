package cargopilot.backend.master.application.service;

import cargopilot.backend.common.history.ChangeResponse;
import cargopilot.backend.common.history.History;
import cargopilot.backend.common.paging.PageQuery;
import cargopilot.backend.common.paging.PageResult;
import cargopilot.backend.common.saving.RecordGate;
import cargopilot.backend.common.settings.CompanySettings;
import cargopilot.backend.master.api.PartnerLookup;
import cargopilot.backend.master.api.PartnerRef;
import cargopilot.backend.master.application.dto.PartnerFilter;
import cargopilot.backend.master.application.dto.PartnerRequest;
import cargopilot.backend.master.application.dto.PartnerResponse;
import cargopilot.backend.master.application.mapper.TradePartnerMapper;
import cargopilot.backend.master.application.port.in.TradePartnerService;
import cargopilot.backend.master.application.port.out.TradePartnerStore;
import cargopilot.backend.master.domain.model.TradePartner;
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
    private final RecordGate gate;
    private final TradePartnerSave steps;

    TradePartnerServiceImpl(TradePartnerStore partners, TradePartnerMapper mapper, History history, CompanySettings settings, RecordGate gate,
            TradePartnerSave steps) {
        this.partners = partners;
        this.mapper = mapper;
        this.history = history;
        this.settings = settings;
        this.gate = gate;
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
        return mapper.toResponse(gate.create(steps, body));
    }

    @Override
    @Transactional
    public PartnerResponse update(long id, PartnerRequest body) {
        return mapper.toResponse(gate.update(steps, id, body.version(), body));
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
