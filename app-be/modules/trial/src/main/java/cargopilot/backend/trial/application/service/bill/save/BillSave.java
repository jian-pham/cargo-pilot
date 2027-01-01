package cargopilot.backend.trial.application.service.bill.save;

import cargopilot.backend.common.rules.RecordFields;
import cargopilot.backend.common.saving.step.OptStep;
import cargopilot.backend.common.saving.step.SaveSteps;
import cargopilot.backend.common.saving.step.Saving;
import cargopilot.backend.common.tenancy.TenantContext;
import cargopilot.backend.common.tenancy.port.TenantRegistry;
import cargopilot.backend.trial.application.dto.BillRequest;
import cargopilot.backend.trial.application.mapper.BillMapper;
import cargopilot.backend.trial.application.port.out.BillStore;
import cargopilot.backend.trial.application.service.bill.step.BillCreditStep;
import cargopilot.backend.trial.application.service.logic.RateDate;
import cargopilot.backend.trial.application.service.logic.VatCalculation;
import cargopilot.backend.trial.domain.model.Amounts;
import cargopilot.backend.trial.domain.model.Bill;
import java.math.BigDecimal;
import java.util.List;
import org.springframework.stereotype.Component;

@Component
public class BillSave implements SaveSteps<BillRequest, BillRequest, Bill> {
    private static final RecordFields<Bill> FIELDS = RecordFields.<Bill>of("ACC_OPR_TRL", BillRequest.class)
            .text("number", Bill::getNumber)
            .text("currency", Bill::getCurrency, Bill::setCurrency);

    private final BillStore repository;
    private final BillMapper mapper;
    private final TenantRegistry companies;
    private final VatCalculation vat;
    private final RateDate rateDate;
    private final BillCheck check;
    private final List<OptStep<Bill, ?>> options;

    BillSave(BillStore repository, BillMapper mapper, TenantRegistry companies, VatCalculation vat, RateDate rateDate, BillCheck check, BillCreditStep credit) {
        this.repository = repository;
        this.mapper = mapper;
        this.companies = companies;
        this.vat = vat;
        this.rateDate = rateDate;
        this.check = check;
        this.options = List.of(credit);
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
        return BillCreditStep.Owed.of(bill);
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

    @Override
    public List<OptStep<Bill, ?>> options() {
        return options;
    }
}
