package cargopilot.backend.trial.application.service;

import cargopilot.backend.common.logic.port.CompanyLogic;
import cargopilot.backend.common.saving.Saving;
import cargopilot.backend.trial.application.port.out.BillStore;
import cargopilot.backend.trial.domain.model.Bill;
import cargopilot.backend.trial.domain.model.BillLogic;
import cargopilot.backend.trial.domain.model.CreditAction;
import java.math.BigDecimal;
import org.springframework.stereotype.Component;

/** What happens when a customer would owe more than the limit. The only class that knows the choices of a company about it. */
@Component
class CreditCheck {
    private static final String FIELD = "customerId";
    private static final String ABOVE_LIMIT = "creditLimit";

    /** What the customer of a stored bill owed by it. */
    record Owed(Long customerId, BigDecimal amount) {
        static Owed of(Bill bill) {
            return new Owed(bill.getCustomerId(), bill.getLocalTotal());
        }

        /** Whether the bill now makes some customer owe more. Correcting an old one down must always work. */
        private boolean isRaisedBy(Bill bill) {
            return !customerId.equals(bill.getCustomerId()) || bill.getLocalTotal().compareTo(amount) > 0;
        }
    }

    private final CompanyLogic logic;
    private final BillStore bills;

    CreditCheck(CompanyLogic logic, BillStore bills) {
        this.logic = logic;
        this.bills = bills;
    }

    /** Only for a bill with nothing wrong: it asks the database. */
    void check(Saving<Bill> saving) {
        var action = logic.get(BillLogic.CREDIT);
        var bill = saving.record();
        if (action == CreditAction.OFF || !saving.added() && !saving.stored(Owed.class).isRaisedBy(bill)) {
            return;
        }
        var limit = logic.get(BillLogic.CREDIT_LIMIT);
        var owed = bills.owedBy(bill.getCustomerId(), saving.added() ? 0 : bill.getId()).add(bill.getLocalTotal());
        if (owed.compareTo(limit) <= 0) {
            return;
        }
        switch (action) {
            case WARN -> saving.warn(FIELD, ABOVE_LIMIT, owed, limit);
            case REFUSE -> saving.wrong(FIELD, ABOVE_LIMIT, owed, limit);
            case OFF -> { }
        }
    }
}
