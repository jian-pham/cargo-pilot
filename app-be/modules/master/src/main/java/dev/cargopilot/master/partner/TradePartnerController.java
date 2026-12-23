package dev.cargopilot.master.partner;

import dev.cargopilot.common.web.Envelope;
import dev.cargopilot.common.web.PageQuery;
import dev.cargopilot.common.web.Problem;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** Plain CRUD: no rule beyond the constraints, so no service layer either. */
@RestController
@RequestMapping("/api/partners")
@Transactional
class TradePartnerController {
    record PartnerRequest(
            @NotBlank @Size(max = 20) @Pattern(regexp = "[A-Z0-9-]*") String code,
            @NotBlank @Size(max = 200) String name,
            @Size(max = 30) String taxId, @Size(max = 500) String address, @Email @Size(max = 200) String email,
            boolean active, int version) {}

    record PartnerResponse(Long id, String code, String name, String taxId, String address, String email, boolean active, int version) {
        static PartnerResponse of(TradePartner p) {
            return new PartnerResponse(p.getId(), p.code, p.name, p.taxId, p.address, p.email, p.active, p.getVersion());
        }
    }

    private final TradePartnerRepository partners;
    private final JdbcClient jdbc;

    TradePartnerController(TradePartnerRepository partners, JdbcClient jdbc) {
        this.partners = partners;
        this.jdbc = jdbc;
    }

    @GetMapping
    @PreAuthorize("hasAuthority('partner:read')")
    @Transactional(readOnly = true)
    public Envelope<List<PartnerResponse>> list(@Valid PageQuery query) {
        String where = " from master.trade_partner where code ilike :q or name ilike :q";
        var rows = jdbc.sql("select id, code, name, tax_id, address, email, active, version" + where + " order by code limit :size offset :offset")
                .param("q", query.like()).param("size", query.size()).param("offset", query.offset())
                .query(PartnerResponse.class).list();
        long total = jdbc.sql("select count(*)" + where).param("q", query.like()).query(Long.class).single();
        return new Envelope<>(rows, query.meta(total));
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAuthority('partner:read')")
    @Transactional(readOnly = true)
    public Envelope<PartnerResponse> get(@PathVariable long id) {
        return Envelope.of(PartnerResponse.of(find(id)));
    }

    @PostMapping
    @PreAuthorize("hasAuthority('partner:write')")
    @ResponseStatus(HttpStatus.CREATED)
    public Envelope<PartnerResponse> create(@Valid @RequestBody PartnerRequest body) {
        return save(new TradePartner(), body);
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAuthority('partner:write')")
    public Envelope<PartnerResponse> update(@PathVariable long id, @Valid @RequestBody PartnerRequest body) {
        var partner = find(id);
        Problem.checkVersion(body.version(), partner.getVersion());
        return save(partner, body);
    }

    private Envelope<PartnerResponse> save(TradePartner p, PartnerRequest body) {
        p.code = body.code();
        p.name = body.name();
        p.taxId = body.taxId();
        p.address = body.address();
        p.email = body.email();
        p.active = body.active();
        return Envelope.of(PartnerResponse.of(partners.saveAndFlush(p)));
    }

    private TradePartner find(long id) {
        return partners.findById(id).orElseThrow(() -> Problem.notFound("trade partner", id));
    }
}
