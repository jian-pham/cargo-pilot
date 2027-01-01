package cargopilot.backend.trial.application.service.bill.util;

import cargopilot.backend.common.paging.PageQuery;
import cargopilot.backend.common.paging.PageResult;
import cargopilot.backend.common.tenancy.TenantContext;
import cargopilot.backend.common.tenancy.port.TenantRegistry;
import cargopilot.backend.master.api.PartnerLookup;
import cargopilot.backend.master.api.PartnerRef;
import cargopilot.backend.trial.application.dto.BillResponse;
import cargopilot.backend.trial.application.dto.BillStart;
import cargopilot.backend.trial.application.mapper.BillMapper;
import cargopilot.backend.trial.application.service.logic.RateDate;
import cargopilot.backend.trial.application.service.logic.VatCalculation;
import cargopilot.backend.trial.domain.model.Bill;
import org.springframework.data.domain.Page;
import org.springframework.stereotype.Component;

/** What is told about bills: with the names of their customers, and in the currency of the company. */
@Component
public class BillAnswers {
    private final BillMapper mapper;
    private final PartnerLookup partners;
    private final TenantRegistry companies;
    private final VatCalculation vat;
    private final RateDate rateDate;

    BillAnswers(BillMapper mapper, PartnerLookup partners, TenantRegistry companies, VatCalculation vat, RateDate rateDate) {
        this.mapper = mapper;
        this.partners = partners;
        this.companies = companies;
        this.vat = vat;
        this.rateDate = rateDate;
    }

    public BillStart start() {
        return new BillStart(vat.today(), rateDate.today(), localCurrency());
    }

    public PageResult<BillResponse> page(PageQuery query, Page<Bill> page) {
        var customers = partners.findAll(page.map(Bill::getCustomerId).toSet());
        return PageResult.of(query, page, bill -> answer(bill, customers.get(bill.getCustomerId())));
    }

    public BillResponse one(Bill bill) {
        return answer(bill, partners.find(bill.getCustomerId()).orElse(null));
    }

    private BillResponse answer(Bill bill, PartnerRef customer) {
        return mapper.toResponse(bill, customer, localCurrency(), bill.getCurrency());
    }

    private String localCurrency() {
        return companies.currencyOf(TenantContext.current());
    }
}
