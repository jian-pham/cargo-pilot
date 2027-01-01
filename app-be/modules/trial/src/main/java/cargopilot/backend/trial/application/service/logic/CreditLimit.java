package cargopilot.backend.trial.application.service.logic;

import cargopilot.backend.common.logic.LogicOption;
import cargopilot.backend.common.logic.OptionLogic;
import cargopilot.backend.common.logic.port.CompanyLogic;
import cargopilot.backend.trial.application.port.out.BillStore;
import cargopilot.backend.trial.domain.model.BillLogic;
import cargopilot.backend.trial.domain.model.CreditAction;
import cargopilot.backend.trial.domain.model.DemoLogic;
import java.math.BigDecimal;
import java.util.function.Supplier;

/**
 * What happens above a limit. The only class that knows the choices of a company about it. It knows no bill, no order and no save, so whoever has the facts can
 * ask it (ADR 0039, point 6).
 *
 * <p>There are two options, because they decide two things: what a customer may owe with all bills together, and what one order may come to. An order of the demo
 * names its customer in words, so nothing could be added up for it.
 */
@OptionLogic
public class CreditLimit {
    public enum Verdict { WITHIN, ASK, REFUSE }

    /** @param amount that was compared with the limit. Both are null when nobody looks */
    public record Answer(Verdict verdict, BigDecimal amount, BigDecimal limit) {}

    private final CompanyLogic logic;
    private final BillStore bills;

    CreditLimit(CompanyLogic logic, BillStore bills) {
        this.logic = logic;
        this.bills = bills;
    }

    public LogicOption<CreditAction> optionOfCustomers() {
        return BillLogic.CREDIT;
    }

    public LogicOption<CreditAction> optionOfOrders() {
        return DemoLogic.LIMIT;
    }

    /**
     * @param bill that is not counted among the others, or 0
     * @param total of that bill, in the currency of the company
     */
    public Answer ofCustomer(CreditAction choice, long customer, long bill, BigDecimal total) {
        return answer(choice, BillLogic.CREDIT_LIMIT, () -> bills.owedBy(customer, bill).add(total));
    }

    /** @param total in the currency of the company */
    public Answer ofOrder(CreditAction choice, BigDecimal total) {
        return answer(choice, DemoLogic.LIMIT_AMOUNT, () -> total);
    }

    /** @param amount only asked for when somebody looks at it */
    private Answer answer(CreditAction choice, LogicOption<BigDecimal> most, Supplier<BigDecimal> amount) {
        if (choice == CreditAction.OFF) {
            return new Answer(Verdict.WITHIN, null, null);
        }
        var limit = logic.get(most);
        var reached = amount.get();
        if (reached.compareTo(limit) <= 0) {
            return new Answer(Verdict.WITHIN, reached, limit);
        }
        return new Answer(choice == CreditAction.WARN ? Verdict.ASK : Verdict.REFUSE, reached, limit);
    }
}
