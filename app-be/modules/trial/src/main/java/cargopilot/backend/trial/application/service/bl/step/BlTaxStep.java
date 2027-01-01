package cargopilot.backend.trial.application.service.bl.step;

import cargopilot.backend.common.logic.LogicOption;
import cargopilot.backend.common.saving.step.OptStep;
import cargopilot.backend.common.saving.step.Saving;
import cargopilot.backend.common.tenancy.TenantContext;
import cargopilot.backend.common.tenancy.port.TenantRegistry;
import cargopilot.backend.trial.domain.model.Amounts;
import cargopilot.backend.trial.domain.model.DemoBl;
import cargopilot.backend.trial.domain.model.DemoBlCharge;
import cargopilot.backend.trial.domain.model.DemoBlLogic;
import cargopilot.backend.trial.domain.model.DemoBlTax;
import java.math.BigDecimal;
import org.springframework.stereotype.Component;

/** bl.tax: what the customer is charged has VAT, or not. It also adds everything up. */
@Component
public class BlTaxStep implements OptStep<DemoBl, DemoBlTax> {
    private static final BigDecimal HUNDRED = BigDecimal.valueOf(100);

    private final TenantRegistry companies;

    BlTaxStep(TenantRegistry companies) {
        this.companies = companies;
    }

    @Override
    public LogicOption<DemoBlTax> option() {
        return DemoBlLogic.TAX;
    }

    @Override
    public void before(DemoBlTax choice, Saving<DemoBl> saving) {
        var bl = saving.record();
        String currency = companies.currencyOf(TenantContext.current());
        bl.addUp(choice == DemoBlTax.NONE ? BigDecimal.ZERO : Amounts.sum(bl.getCharges(), charge -> taxOf(charge, currency)));
    }

    private static BigDecimal taxOf(DemoBlCharge charge, String currency) {
        return Amounts.round(charge.amount().multiply(charge.vatPercent()).divide(HUNDRED), currency);
    }
}
