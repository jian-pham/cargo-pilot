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
import cargopilot.backend.trial.domain.model.DemoBlTax;
import java.math.BigDecimal;
import java.util.List;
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

    /** The amounts that it adds up. */
    @Override
    public List<Class<? extends OptStep<DemoBl, ?>>> needs() {
        return List.of(BlCurrenciesStep.class);
    }

    @Override
    public void before(DemoBlTax choice, Saving<DemoBl> saving) {
        var bl = saving.record();
        if (!bl.canAddUp()) {
            return;
        }
        String currency = companies.currencyOf(TenantContext.current());
        bl.addUp(choice == DemoBlTax.NONE ? BigDecimal.ZERO : Amounts.sum(bl.getCharges(), charge -> taxOf(charge, currency)));
    }

    /** A missing percentage is refused below. */
    private static BigDecimal taxOf(DemoBlFreight charge, String currency) {
        return charge.vatPercent() == null ? BigDecimal.ZERO : Amounts.round(charge.localAmount().multiply(charge.vatPercent()).divide(HUNDRED), currency);
    }

    @Override
    public void check(DemoBlTax choice, Saving<DemoBl> saving) {
        var charges = saving.record().getCharges();
        for (int at = 0; at < charges.size(); at++) {
            if (choice == DemoBlTax.VAT && charges.get(at).vatPercent() == null) {
                saving.wrong(DemoBlTable.CHARGES.cell(at, "vatPercent"), FieldError.MISSING);
            }
        }
    }
}
