package dev.cargopilot.master.service;

import dev.cargopilot.common.web.Envelope;
import dev.cargopilot.common.web.PageQuery;
import dev.cargopilot.common.web.Problem;
import dev.cargopilot.master.api.PartnerLookup;
import dev.cargopilot.master.api.PartnerRef;
import dev.cargopilot.master.dto.PartnerRequest;
import dev.cargopilot.master.dto.PartnerResponse;
import dev.cargopilot.master.entity.TradePartner;
import dev.cargopilot.master.mapper.TradePartnerMapper;
import dev.cargopilot.master.repository.TradePartnerRepository;
import java.util.Collection;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Read-only unless a method says otherwise: forgetting it on a write fails at once instead of going unnoticed. */
@Service
@Transactional(readOnly = true)
public class TradePartnerService implements PartnerLookup {
    private final TradePartnerRepository partners;
    private final TradePartnerMapper mapper;

    TradePartnerService(TradePartnerRepository partners, TradePartnerMapper mapper) {
        this.partners = partners;
        this.mapper = mapper;
    }

    public Envelope<List<PartnerResponse>> list(PageQuery query) {
        // JPA counts rows in an int. A page beyond that is empty anyway, so stop at the last one it can ask for.
        int page = Math.min(query.page(), Integer.MAX_VALUE / query.size());
        var found = partners.search(query.like(), PageRequest.of(page, query.size(), Sort.by("code")));
        return Envelope.page(query, found.map(mapper::toResponse).getContent(), found.getTotalElements());
    }

    public PartnerResponse get(long id) {
        return mapper.toResponse(existing(id));
    }

    @Transactional
    public PartnerResponse create(PartnerRequest body) {
        return save(mapper.toEntity(body));
    }

    @Transactional
    public PartnerResponse update(long id, PartnerRequest body) {
        var partner = existing(id);
        Problem.checkVersion(body.version(), partner.getVersion());
        mapper.update(partner, body);
        return save(partner);
    }

    @Override
    public Optional<PartnerRef> find(long id) {
        return partners.findById(id).map(mapper::toRef);
    }

    @Override
    public Map<Long, PartnerRef> findAll(Collection<Long> ids) {
        return partners.findAllById(ids).stream().map(mapper::toRef)
                .collect(Collectors.toMap(PartnerRef::id, Function.identity()));
    }

    private PartnerResponse save(TradePartner partner) {
        // Flushed here so that the answer carries the new version and a refusal by the database surfaces.
        return mapper.toResponse(partners.saveAndFlush(partner));
    }

    private TradePartner existing(long id) {
        return partners.findById(id).orElseThrow(() -> Problem.notFound("trade partner", id));
    }
}
