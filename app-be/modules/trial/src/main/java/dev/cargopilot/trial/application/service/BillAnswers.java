package dev.cargopilot.trial.application.service;

import dev.cargopilot.common.paging.PageQuery;
import dev.cargopilot.common.paging.PageResult;
import dev.cargopilot.common.tenancy.TenantContext;
import dev.cargopilot.common.tenancy.port.TenantRegistry;
import dev.cargopilot.master.api.PartnerLookup;
import dev.cargopilot.master.api.PartnerRef;
import dev.cargopilot.trial.application.dto.BillResponse;
import dev.cargopilot.trial.application.dto.BillStart;
import dev.cargopilot.trial.application.mapper.BillMapper;
import dev.cargopilot.trial.domain.model.Bill;
import org.springframework.data.domain.Page;
import org.springframework.stereotype.Component;

/** What is told about bills: with the names of their customers, and in the currency of the company. */
@Component
class BillAnswers {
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

    BillStart start() {
        return new BillStart(vat.today(), rateDate.today(), localCurrency());
    }

    PageResult<BillResponse> page(PageQuery query, Page<Bill> page) {
        var customers = partners.findAll(page.map(Bill::getCustomerId).toSet());
        return PageResult.of(query, page, bill -> answer(bill, customers.get(bill.getCustomerId())));
    }

    BillResponse one(Bill bill) {
        return answer(bill, partners.find(bill.getCustomerId()).orElse(null));
    }

    private BillResponse answer(Bill bill, PartnerRef customer) {
        return mapper.toResponse(bill, customer, localCurrency(), bill.getCurrency());
    }

    private String localCurrency() {
        return companies.currencyOf(TenantContext.current());
    }
}
