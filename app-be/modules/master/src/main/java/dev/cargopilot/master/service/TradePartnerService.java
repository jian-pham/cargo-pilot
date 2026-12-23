package dev.cargopilot.master.service;

import dev.cargopilot.common.web.Envelope;
import dev.cargopilot.common.web.PageQuery;
import dev.cargopilot.common.web.Problem;
import dev.cargopilot.master.api.PartnerLookup;
import dev.cargopilot.master.api.PartnerRef;
import dev.cargopilot.master.dto.PartnerRequest;
import dev.cargopilot.master.dto.PartnerResponse;
import dev.cargopilot.master.entity.TradePartner;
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

    TradePartnerService(TradePartnerRepository partners) {
        this.partners = partners;
    }

    public Envelope<List<PartnerResponse>> list(PageQuery query) {
        // JPA counts rows in an int. A page beyond that is empty anyway, so stop at the last one it can ask for.
        int page = Math.min(query.page(), Integer.MAX_VALUE / query.size());
        var found = partners.search(query.like(), PageRequest.of(page, query.size(), Sort.by("code")));
        return Envelope.page(query, found.map(TradePartnerService::toResponse).getContent(), found.getTotalElements());
    }

    public PartnerResponse get(long id) {
        return toResponse(existing(id));
    }

    @Transactional
    public PartnerResponse create(PartnerRequest body) {
        return save(new TradePartner(), body);
    }

    @Transactional
    public PartnerResponse update(long id, PartnerRequest body) {
        var partner = existing(id);
        Problem.checkVersion(body.version(), partner.getVersion());
        return save(partner, body);
    }

    @Override
    public Optional<PartnerRef> find(long id) {
        return partners.findById(id).map(TradePartnerService::toRef);
    }

    @Override
    public Map<Long, PartnerRef> findAll(Collection<Long> ids) {
        return partners.findAllById(ids).stream().map(TradePartnerService::toRef)
                .collect(Collectors.toMap(PartnerRef::id, Function.identity()));
    }

    private PartnerResponse save(TradePartner partner, PartnerRequest body) {
        partner.setCode(body.code());
        partner.setName(body.name());
        partner.setTaxId(body.taxId());
        partner.setAddress(body.address());
        partner.setEmail(body.email());
        partner.setActive(body.active());
        // Flushed here so that the answer carries the new version and a refusal by the database surfaces.
        return toResponse(partners.saveAndFlush(partner));
    }

    private TradePartner existing(long id) {
        return partners.findById(id).orElseThrow(() -> Problem.notFound("trade partner", id));
    }

    private static PartnerResponse toResponse(TradePartner p) {
        return new PartnerResponse(p.getId(), p.getCode(), p.getName(), p.getTaxId(), p.getAddress(), p.getEmail(), p.isActive(), p.getVersion());
    }

    private static PartnerRef toRef(TradePartner p) {
        return new PartnerRef(p.getId(), p.getCode(), p.getName(), p.isActive());
    }
}
