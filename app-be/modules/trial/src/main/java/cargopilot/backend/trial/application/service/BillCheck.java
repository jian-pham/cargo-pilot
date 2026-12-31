package cargopilot.backend.trial.application.service;

import cargopilot.backend.common.error.FieldError;
import cargopilot.backend.common.saving.Saving;
import cargopilot.backend.master.api.PartnerLookup;
import cargopilot.backend.master.api.PartnerRef;
import cargopilot.backend.trial.domain.model.Amounts;
import cargopilot.backend.trial.domain.model.Bill;
import cargopilot.backend.trial.domain.model.VatWay;
import java.math.BigDecimal;
import org.springframework.stereotype.Component;

/** Everything that can be wrong with a bill. */
@Component
class BillCheck {
    /** More does not fit the column. */
    private static final BigDecimal MOST = new BigDecimal("999999999999999");

    private final PartnerLookup partners;
    private final CreditCheck credit;

    BillCheck(PartnerLookup partners, CreditCheck credit) {
        this.partners = partners;
        this.credit = credit;
    }

    void check(Saving<Bill> saving) {
        checkCustomer(saving);
        checkRateDate(saving);
        checkCurrency(saving);
        checkRate(saving);
        checkTypedVat(saving);
        // What was worked out is there only when nothing above is wrong.
        if (!saving.isRefused() && saving.record().getLocalTotal().compareTo(MOST) > 0) {
            saving.wrong("rate", FieldError.INVALID);
        }
        if (!saving.isRefused()) {
            credit.check(saving);
        }
    }

    private void checkCustomer(Saving<Bill> saving) {
        Long customer = saving.record().getCustomerId();
        // The stored customer may have become inactive meanwhile.
        boolean same = !saving.added() && saving.stored(CreditCheck.Owed.class).customerId().equals(customer);
        if (!same && partners.find(customer).filter(PartnerRef::active).isEmpty()) {
            saving.wrong("customerId", FieldError.INVALID);
        }
    }

    private static void checkRateDate(Saving<Bill> saving) {
        if (saving.record().getRateDate() == null) {
            saving.wrong("departureDate", FieldError.MISSING);
        }
    }

    private static void checkCurrency(Saving<Bill> saving) {
        String currency = saving.record().getCurrency();
        if (currency == null) {
            saving.wrong("currency", FieldError.MISSING);
        } else if (!Amounts.isCurrency(currency)) {
            saving.wrong("currency", FieldError.INVALID);
        } else {
            checkDecimals(saving);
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

    private static void checkRate(Saving<Bill> saving) {
        if (saving.record().getRate() == null) {
            saving.wrong("rate", FieldError.MISSING);
        }
    }

    private static void checkTypedVat(Saving<Bill> saving) {
        var bill = saving.record();
        if (bill.getVatWay() == VatWay.BY_HAND && bill.getTypedVat() == null) {
            saving.wrong("vat", FieldError.MISSING);
        } else if (bill.getVatWay() != VatWay.BY_HAND && bill.getTypedVat() != null) {
            saving.wrong("vat", "workedOut");
        }
    }
}
