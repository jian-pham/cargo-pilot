package dev.cargopilot.trial.application.service.demo;

import dev.cargopilot.common.error.FieldError;
import dev.cargopilot.common.logic.LogicOption;
import dev.cargopilot.common.saving.OptStep;
import dev.cargopilot.common.saving.Saving;
import dev.cargopilot.common.tenancy.TenantContext;
import dev.cargopilot.common.tenancy.port.TenantRegistry;
import dev.cargopilot.trial.domain.model.Amounts;
import dev.cargopilot.trial.domain.model.DemoCurrencies;
import dev.cargopilot.trial.domain.model.DemoLogic;
import dev.cargopilot.trial.domain.model.DemoOrder;
import java.math.BigDecimal;
import org.springframework.stereotype.Component;

/** demo.currency: only the currency of the company, or any with its rate. */
@Component
class CurrencyStep implements OptStep<DemoOrder, DemoCurrencies> {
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
