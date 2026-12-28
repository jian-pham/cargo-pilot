package dev.cargopilot.trial.application.service;

import dev.cargopilot.common.error.FieldError;
import dev.cargopilot.common.rules.RecordFields;
import dev.cargopilot.common.saving.SaveSteps;
import dev.cargopilot.common.saving.Saving;
import dev.cargopilot.common.tenancy.TenantContext;
import dev.cargopilot.common.tenancy.port.TenantRegistry;
import dev.cargopilot.master.api.PartnerLookup;
import dev.cargopilot.master.api.PartnerRef;
import dev.cargopilot.trial.application.dto.BillRequest;
import dev.cargopilot.trial.application.mapper.BillMapper;
import dev.cargopilot.trial.application.port.out.BillStore;
import dev.cargopilot.trial.domain.model.Amounts;
import dev.cargopilot.trial.domain.model.Bill;
import dev.cargopilot.trial.domain.model.VatLine;
import dev.cargopilot.trial.domain.model.VatWay;
import java.math.BigDecimal;
import org.springframework.stereotype.Component;

@Component
class BillSave implements SaveSteps<BillRequest, BillRequest, Bill> {
    private static final RecordFields<Bill> FIELDS = RecordFields.<Bill>of("ACC_OPR_TRL", BillRequest.class)
            .text("number", Bill::getNumber)
            .text("currency", Bill::getCurrency, Bill::setCurrency);

    /** More does not fit the column. */
    private static final BigDecimal MOST = new BigDecimal("999999999999999");

    private final BillStore repository;
    private final BillMapper mapper;
    private final PartnerLookup partners;
    private final TenantRegistry companies;
    private final VatCalculation vat;
    private final RateDate rateDate;
    private final CreditCheck credit;

    BillSave(BillStore repository, BillMapper mapper, PartnerLookup partners, TenantRegistry companies, VatCalculation vat, RateDate rateDate, CreditCheck credit) {
        this.repository = repository;
        this.mapper = mapper;
        this.partners = partners;
        this.companies = companies;
        this.vat = vat;
        this.rateDate = rateDate;
        this.credit = credit;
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
        bill.setVatLines(vat.linesOf(bill.getVatWay(), bill.getCurrency(), bill.getLines(), bill.getTypedVat()));
        bill.setNet(Amounts.sum(bill.getLines(), line -> line.amount()));
        bill.setVat(Amounts.sum(bill.getVatLines(), VatLine::amount));
        bill.setTotal(bill.getNet().add(bill.getVat()));
        bill.setLocalTotal(Amounts.round(bill.getTotal().multiply(bill.getRate()), local));
    }

    @Override
    public void check(Saving<Bill> saving) {
        var bill = saving.record();
        // The stored customer may have become inactive meanwhile.
        boolean sameCustomer = !saving.added() && saving.stored(CreditCheck.Owed.class).customerId().equals(bill.getCustomerId());
        if (!sameCustomer && partners.find(bill.getCustomerId()).filter(PartnerRef::active).isEmpty()) {
            saving.wrong("customerId", FieldError.INVALID);
        }
        if (bill.getRateDate() == null) {
            saving.wrong("departureDate", FieldError.MISSING);
        }
        if (bill.getCurrency() == null) {
            saving.wrong("currency", FieldError.MISSING);
        } else if (!Amounts.isCurrency(bill.getCurrency())) {
            saving.wrong("currency", FieldError.INVALID);
        } else {
            checkDecimals(saving);
        }
        if (bill.getRate() == null) {
            saving.wrong("rate", FieldError.MISSING);
        }
        if (bill.getVatWay() == VatWay.BY_HAND && bill.getTypedVat() == null) {
            saving.wrong("vat", FieldError.MISSING);
        } else if (bill.getVatWay() != VatWay.BY_HAND && bill.getTypedVat() != null) {
            saving.wrong("vat", "workedOut");
        }
        if (!saving.isRefused() && bill.getLocalTotal().compareTo(MOST) > 0) {
            saving.wrong("rate", FieldError.INVALID);
        }
        if (!saving.isRefused()) {
            credit.check(saving);
        }
    }

    /** Never rounded silently: it is what the user typed. */
    private static void checkDecimals(Saving<Bill> saving) {
        var bill = saving.record();
        int most = Amounts.decimalsOf(bill.getCurrency());
        for (int i = 0; i < bill.getLines().size(); i++) {
            if (hasMore(bill.getLines().get(i).amount(), most)) {
                saving.wrong("lines[" + i + "].amount", "decimals", most);
            }
        }
        if (bill.getTypedVat() != null && hasMore(bill.getTypedVat(), most)) {
            saving.wrong("vat", "decimals", most);
        }
    }

    private static boolean hasMore(BigDecimal amount, int decimals) {
        return amount.stripTrailingZeros().scale() > decimals;
    }
}
