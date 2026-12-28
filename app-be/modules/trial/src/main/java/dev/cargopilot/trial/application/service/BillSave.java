package dev.cargopilot.trial.application.service;

import dev.cargopilot.common.rules.RecordFields;
import dev.cargopilot.common.saving.SaveSteps;
import dev.cargopilot.common.saving.Saving;
import dev.cargopilot.common.tenancy.TenantContext;
import dev.cargopilot.common.tenancy.port.TenantRegistry;
import dev.cargopilot.trial.application.dto.BillRequest;
import dev.cargopilot.trial.application.mapper.BillMapper;
import dev.cargopilot.trial.application.port.out.BillStore;
import dev.cargopilot.trial.domain.model.Amounts;
import dev.cargopilot.trial.domain.model.Bill;
import java.math.BigDecimal;
import org.springframework.stereotype.Component;

@Component
class BillSave implements SaveSteps<BillRequest, BillRequest, Bill> {
    private static final RecordFields<Bill> FIELDS = RecordFields.<Bill>of("ACC_OPR_TRL", BillRequest.class)
            .text("number", Bill::getNumber)
            .text("currency", Bill::getCurrency, Bill::setCurrency);

    private final BillStore repository;
    private final BillMapper mapper;
    private final TenantRegistry companies;
    private final VatCalculation vat;
    private final RateDate rateDate;
    private final BillCheck check;

    BillSave(BillStore repository, BillMapper mapper, TenantRegistry companies, VatCalculation vat, RateDate rateDate, BillCheck check) {
        this.repository = repository;
        this.mapper = mapper;
        this.companies = companies;
        this.vat = vat;
        this.rateDate = rateDate;
        this.check = check;
    }

    @Override
    public String name() {
        return "trial bill";
    }

    @Override
    public BillStore repository() {
        return repository;
    }

    @Override
    public RecordFields<Bill> fields() {
        return FIELDS;
    }

    @Override
    public Object remember(Bill bill) {
        return CreditCheck.Owed.of(bill);
    }

    /** It keeps the choices of today, also when the company chooses otherwise later. */
    @Override
    public Bill create(BillRequest body) {
        var bill = new Bill(vat.today(), rateDate.today());
        mapper.update(bill, body);
        return bill;
    }

    @Override
    public void change(Bill bill, BillRequest body) {
        mapper.update(bill, body);
    }

    @Override
    public void calculate(Saving<Bill> saving) {
        var bill = saving.record();
        bill.setRateDate(rateDate.of(bill.getRateDateFrom(), bill.getBillDate(), bill.getDepartureDate()));
        String local = companies.currencyOf(TenantContext.current());
        if (local.equals(bill.getCurrency())) {
            bill.setRate(BigDecimal.ONE);
        }
        if (!Amounts.isCurrency(bill.getCurrency()) || bill.getRate() == null) {
            return;
        }
        bill.addUp(vat.linesOf(bill.getVatWay(), bill.getCurrency(), bill.getLines(), bill.getTypedVat()), local);
    }

    @Override
    public void check(Saving<Bill> saving) {
        check.check(saving);
    }
}
