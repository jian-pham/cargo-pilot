package cargopilot.backend.trial.application.service.bl.step;

import cargopilot.backend.common.error.FieldError;
import cargopilot.backend.common.logic.LogicOption;
import cargopilot.backend.common.saving.step.OptStep;
import cargopilot.backend.common.saving.step.Saving;
import cargopilot.backend.common.tenancy.TenantContext;
import cargopilot.backend.common.tenancy.port.TenantRegistry;
import cargopilot.backend.trial.domain.model.Amounts;
import cargopilot.backend.trial.domain.model.DemoBl;
import cargopilot.backend.trial.domain.model.DemoBlFreight;
import cargopilot.backend.trial.domain.model.DemoBlLogic;
import cargopilot.backend.trial.domain.model.DemoBlTable;
import cargopilot.backend.trial.domain.model.DemoCurrencies;
import java.math.BigDecimal;
import org.springframework.stereotype.Component;

/** bl.currencies: the freight is only in the currency of the company, or each line in any with its exchange rate. It also works out the amounts of each line. */
@Component
public class BlCurrenciesStep implements OptStep<DemoBl, DemoCurrencies> {
    /** So that the sums of all lines fit in the database. */
    private static final BigDecimal MOST = new BigDecimal("1000000000000");

    private final TenantRegistry companies;

    BlCurrenciesStep(TenantRegistry companies) {
        this.companies = companies;
    }

    @Override
    public LogicOption<DemoCurrencies> option() {
        return DemoBlLogic.CURRENCIES;
    }

    @Override
    public void before(DemoCurrencies choice, Saving<DemoBl> saving) {
        String local = companies.currencyOf(TenantContext.current());
        saving.record().changeFreight(line -> workedOut(choice == DemoCurrencies.OWN || local.equals(line.currency()) ? line.in(local, BigDecimal.ONE, null) : line, local));
    }

    /** What is missing or wrong is refused below. */
    private static DemoBlFreight workedOut(DemoBlFreight line, String local) {
        if (!Amounts.isCurrency(line.currency()) || line.exchangeRate() == null) {
            return line;
        }
        var amount = Amounts.round(line.rate().multiply(line.quantity()), line.currency());
        return line.with(amount, Amounts.round(amount.multiply(line.exchangeRate()), local));
    }

    @Override
    public void check(DemoCurrencies choice, Saving<DemoBl> saving) {
        String local = companies.currencyOf(TenantContext.current());
        for (var table : DemoBlTable.values()) {
            var lines = saving.record().freight(table);
            for (int at = 0; at < lines.size(); at++) {
                check(saving, table, at, lines.get(at), local);
            }
        }
    }

    private static void check(Saving<DemoBl> saving, DemoBlTable table, int at, DemoBlFreight line, String local) {
        if (line.currency() == null) {
            saving.wrong(table.cell(at, "currency"), FieldError.MISSING);
        } else if (!Amounts.isCurrency(line.currency())) {
            saving.wrong(table.cell(at, "currency"), FieldError.INVALID);
        } else if (!local.equals(line.currency())) {
            require(saving, table.cell(at, "exchangeRate"), line.exchangeRate());
            require(saving, table.cell(at, "exchangeDay"), line.exchangeDay());
        }
        if (line.amount() != null && line.amount().compareTo(MOST) > 0) {
            saving.wrong(table.cell(at, "amount"), "Max", MOST);
        } else if (line.localAmount() != null && line.localAmount().compareTo(MOST) > 0) {
            saving.wrong(table.cell(at, "localAmount"), "Max", MOST);
        }
    }

    private static void require(Saving<DemoBl> saving, String cell, Object value) {
        if (value == null) {
            saving.wrong(cell, FieldError.MISSING);
        }
    }
}
