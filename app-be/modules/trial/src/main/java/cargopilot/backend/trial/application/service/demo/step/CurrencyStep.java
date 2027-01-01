package cargopilot.backend.trial.application.service.demo.step;

import cargopilot.backend.common.error.FieldError;
import cargopilot.backend.common.logic.LogicOption;
import cargopilot.backend.common.saving.step.OptStep;
import cargopilot.backend.common.saving.step.Saving;
import cargopilot.backend.common.tenancy.TenantContext;
import cargopilot.backend.common.tenancy.port.TenantRegistry;
import cargopilot.backend.trial.domain.model.Amounts;
import cargopilot.backend.trial.domain.model.DemoCurrencies;
import cargopilot.backend.trial.domain.model.DemoLogic;
import cargopilot.backend.trial.domain.model.DemoOrder;
import java.math.BigDecimal;
import org.springframework.stereotype.Component;

/** demo.currency: only the currency of the company, or any with its rate. */
@Component
public class CurrencyStep implements OptStep<DemoOrder, DemoCurrencies> {
    private final TenantRegistry companies;

    CurrencyStep(TenantRegistry companies) {
        this.companies = companies;
    }

    @Override
    public LogicOption<DemoCurrencies> option() {
        return DemoLogic.CURRENCY;
    }

    @Override
    public void before(DemoCurrencies choice, Saving<DemoOrder> saving) {
        var order = saving.record();
        String local = companies.currencyOf(TenantContext.current());
        if (choice == DemoCurrencies.OWN) {
            order.setCurrency(local);
        }
        if (local.equals(order.getCurrency())) {
            order.setRate(BigDecimal.ONE);
        }
    }

    @Override
    public void check(DemoCurrencies choice, Saving<DemoOrder> saving) {
        var order = saving.record();
        if (order.getCurrency() == null) {
            saving.wrong("currency", FieldError.MISSING);
        } else if (!Amounts.isCurrency(order.getCurrency())) {
            saving.wrong("currency", FieldError.INVALID);
        }
        if (order.getRate() == null) {
            saving.wrong("rate", FieldError.MISSING);
        }
    }
}
