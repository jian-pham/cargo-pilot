package dev.cargopilot.trial.application.service;

import dev.cargopilot.common.history.ChangeResponse;
import dev.cargopilot.common.history.History;
import dev.cargopilot.common.paging.PageQuery;
import dev.cargopilot.common.paging.PageResult;
import dev.cargopilot.common.saving.Saves;
import dev.cargopilot.common.tenancy.TenantContext;
import dev.cargopilot.common.tenancy.port.TenantRegistry;
import dev.cargopilot.master.api.PartnerLookup;
import dev.cargopilot.master.api.PartnerRef;
import dev.cargopilot.trial.application.dto.BillRequest;
import dev.cargopilot.trial.application.dto.BillResponse;
import dev.cargopilot.trial.application.dto.BillStart;
import dev.cargopilot.trial.application.dto.CustomerChoice;
import dev.cargopilot.trial.application.mapper.BillMapper;
import dev.cargopilot.trial.application.port.in.BillService;
import dev.cargopilot.trial.application.port.out.BillStore;
import dev.cargopilot.trial.domain.model.Bill;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
class BillServiceImpl implements BillService {
    private static final Sort NEWEST_FIRST = Sort.by("id").descending();

    private final BillStore bills;
    private final BillMapper mapper;
    private final PartnerLookup partners;
    private final TenantRegistry companies;
    private final History history;
    private final Saves saves;
    private final BillSave steps;
    private final VatCalculation vat;
    private final RateDate rateDate;

    BillServiceImpl(BillStore bills, BillMapper mapper, PartnerLookup partners, TenantRegistry companies, History history, Saves saves, BillSave steps, VatCalculation vat,
            RateDate rateDate) {
        this.bills = bills;
        this.mapper = mapper;
        this.partners = partners;
        this.companies = companies;
        this.history = history;
        this.saves = saves;
        this.steps = steps;
        this.vat = vat;
        this.rateDate = rateDate;
    }

    @Override
    public PageResult<BillResponse> list(PageQuery query) {
        var page = bills.search(query.like(), query.toPageable(NEWEST_FIRST));
        var customers = partners.findAll(page.map(Bill::getCustomerId).toSet());
        return PageResult.of(query, page, bill -> answer(bill, customers.get(bill.getCustomerId())));
    }

    @Override
    public BillStart start() {
        return new BillStart(vat.today(), rateDate.today(), localCurrency());
    }

    @Override
    public PageResult<CustomerChoice> customers(PageQuery query) {
        var found = partners.choices(query);
        var choices = found.items().stream().map(one -> new CustomerChoice(one.id(), one.code(), one.name())).toList();
        return new PageResult<>(choices, found.page(), found.size(), found.total());
    }

    @Override
    public BillResponse get(long id) {
        return answer(steps.find(id));
    }

    @Override
    public PageResult<ChangeResponse> history(long id, PageQuery query) {
        return history.changesOf(Bill.class, steps.find(id).getId(), query);
    }

    @Override
    @Transactional
    public BillResponse create(BillRequest body) {
        return answer(saves.create(steps, body));
    }

    @Override
    @Transactional
    public BillResponse update(long id, BillRequest body) {
        return answer(saves.change(steps, id, body.version(), body));
    }

    private BillResponse answer(Bill bill) {
        return answer(bill, partners.find(bill.getCustomerId()).orElse(null));
    }

    private BillResponse answer(Bill bill, PartnerRef customer) {
        return mapper.toResponse(bill, customer, localCurrency(), bill.getCurrency());
    }

    private String localCurrency() {
        return companies.currencyOf(TenantContext.current());
    }
}
