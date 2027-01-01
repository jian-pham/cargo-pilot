package cargopilot.backend.trial.application.service.bill.step;

import cargopilot.backend.common.logic.LogicOption;
import cargopilot.backend.common.saving.step.OptStep;
import cargopilot.backend.common.saving.step.Saving;
import cargopilot.backend.trial.application.service.logic.CreditLimit;
import cargopilot.backend.trial.domain.model.Bill;
import cargopilot.backend.trial.domain.model.CreditAction;
import java.math.BigDecimal;
import org.springframework.stereotype.Component;

/** bill.credit: only says which fields of a bill {@link CreditLimit} needs, and where its answer is shown. */
@Component
public class BillCreditStep implements OptStep<Bill, CreditAction> {
    private static final String FIELD = "customerId";
    private static final String ABOVE_LIMIT = "creditLimit";

    /** What the customer of a stored bill owed by it. */
    public record Owed(Long customerId, BigDecimal amount) {
        public static Owed of(Bill bill) {
            return new Owed(bill.getCustomerId(), bill.getLocalTotal());
        }

        /** Whether the bill now makes some customer owe more. Correcting an old one down must always work. */
        private boolean isRaisedBy(Bill bill) {
            return !customerId.equals(bill.getCustomerId()) || bill.getLocalTotal().compareTo(amount) > 0;
        }
    }

    private final CreditLimit credit;

    BillCreditStep(CreditLimit credit) {
        this.credit = credit;
    }

    @Override
    public LogicOption<CreditAction> option() {
        return credit.optionOfCustomers();
    }

    /** Only for a bill with nothing wrong: it asks the database. */
    @Override
    public void check(CreditAction choice, Saving<Bill> saving) {
        var bill = saving.record();
        if (saving.isRefused() || !saving.added() && !saving.stored(Owed.class).isRaisedBy(bill)) {
            return;
        }
        var answer = credit.ofCustomer(choice, bill.getCustomerId(), saving.added() ? 0 : bill.getId(), bill.getLocalTotal());
        switch (answer.verdict()) {
            case ASK -> saving.warn(FIELD, ABOVE_LIMIT, answer.amount(), answer.limit());
            case REFUSE -> saving.wrong(FIELD, ABOVE_LIMIT, answer.amount(), answer.limit());
            case WITHIN -> { }
        }
    }
}
