package dev.cargopilot.master.partner;

import dev.cargopilot.common.web.Envelope;
import dev.cargopilot.common.web.PageQuery;
import dev.cargopilot.common.web.Problem;
import dev.cargopilot.master.api.PartnerLookup;
import dev.cargopilot.master.api.PartnerRef;
import java.util.Collection;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Read-only unless a method says otherwise: forgetting it on a write fails at once instead of going unnoticed. */
@Service
@Transactional(readOnly = true)
class TradePartnerService implements PartnerLookup {
    private final TradePartnerRepository partners;
    private final TradePartnerQueries queries;

    TradePartnerService(TradePartnerRepository partners, TradePartnerQueries queries) {
        this.partners = partners;
        this.queries = queries;
    }

    public Envelope<List<PartnerResponse>> list(PageQuery query) {
        return Envelope.page(query, queries.page(query), queries.count(query));
    }

    public PartnerResponse get(long id) {
        return PartnerResponse.of(existing(id));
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
        return queries.refs(List.of(id)).stream().findFirst();
    }

    @Override
    public Map<Long, PartnerRef> findAll(Collection<Long> ids) {
        return queries.refs(ids).stream().collect(Collectors.toMap(PartnerRef::id, Function.identity()));
    }

    private PartnerResponse save(TradePartner p, PartnerRequest body) {
        p.code = body.code();
        p.name = body.name();
        p.taxId = body.taxId();
        p.address = body.address();
        p.email = body.email();
        p.active = body.active();
        // Flushed here so that the answer carries the new version and a refusal by the database surfaces.
        return PartnerResponse.of(partners.saveAndFlush(p));
    }

    private TradePartner existing(long id) {
        return partners.findById(id).orElseThrow(() -> Problem.notFound("trade partner", id));
    }
}
