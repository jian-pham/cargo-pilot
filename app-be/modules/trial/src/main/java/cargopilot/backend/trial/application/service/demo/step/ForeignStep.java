package cargopilot.backend.trial.application.service.demo.step;

import cargopilot.backend.common.error.FieldError;
import cargopilot.backend.common.logic.LogicOption;
import cargopilot.backend.common.saving.step.OptStep;
import cargopilot.backend.common.saving.step.Saving;
import cargopilot.backend.common.tenancy.TenantContext;
import cargopilot.backend.common.tenancy.port.TenantRegistry;
import cargopilot.backend.trial.domain.model.Amounts;
import cargopilot.backend.trial.domain.model.DemoForeign;
import cargopilot.backend.trial.domain.model.DemoLogic;
import cargopilot.backend.trial.domain.model.DemoOrder;
import java.util.List;
import org.springframework.stereotype.Component;

/** demo.foreign: an order in another currency than that of the company needs a note, or not. Any other order is no case for it. */
@Component
public class ForeignStep implements OptStep<DemoOrder, DemoForeign> {
    private final TenantRegistry companies;

    ForeignStep(TenantRegistry companies) {
        this.companies = companies;
    }

    @Override
    public LogicOption<DemoForeign> option() {
        return DemoLogic.FOREIGN;
    }

    @Override
    public List<Class<? extends OptStep<DemoOrder, ?>>> needs() {
        return List.of(CurrencyStep.class);
    }

    /** CurrencyStep has filled in the currency by now, and refuses one that does not exist. */
    @Override
    public boolean when(Saving<DemoOrder> saving) {
        String currency = saving.record().getCurrency();
        return Amounts.isCurrency(currency) && !currency.equals(companies.currencyOf(TenantContext.current()));
    }

    @Override
    public void check(DemoForeign choice, Saving<DemoOrder> saving) {
        if (choice == DemoForeign.EXPLAINED && saving.record().getNote() == null) {
            saving.wrong("note", FieldError.MISSING);
        }
    }
}
