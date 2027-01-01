package cargopilot.backend.trial.application.service.demo.step;

import cargopilot.backend.common.error.FieldError;
import cargopilot.backend.common.logic.LogicOption;
import cargopilot.backend.common.saving.step.OptStep;
import cargopilot.backend.common.saving.step.Saving;
import cargopilot.backend.common.tenancy.TenantContext;
import cargopilot.backend.common.tenancy.port.TenantRegistry;
import cargopilot.backend.trial.domain.model.Amounts;
import cargopilot.backend.trial.domain.model.DemoLogic;
import cargopilot.backend.trial.domain.model.DemoOrder;
import cargopilot.backend.trial.domain.model.DemoOrderLine;
import cargopilot.backend.trial.domain.model.DemoTax;
import java.math.BigDecimal;
import java.util.List;
import org.springframework.stereotype.Component;

/** demo.tax: no tax, one that is added, or one that is added while a part is kept back. The percentages are made up. */
@Component
public class TaxStep implements OptStep<DemoOrder, DemoTax> {
    private static final BigDecimal KEPT_BACK = new BigDecimal("0.04");
    private static final BigDecimal HUNDRED = BigDecimal.valueOf(100);

    private final TenantRegistry companies;

    TaxStep(TenantRegistry companies) {
        this.companies = companies;
    }

    @Override
    public LogicOption<DemoTax> option() {
        return DemoLogic.TAX;
    }

    @Override
    public List<Class<? extends OptStep<DemoOrder, ?>>> needs() {
        return List.of(CurrencyStep.class);
    }

    @Override
    public void before(DemoTax choice, Saving<DemoOrder> saving) {
        var order = saving.record();
        if (choice == DemoTax.NONE) {
            order.setTaxNumber(null);
        }
        if (!order.canAddUp()) {
            return;
        }
        var tax = choice == DemoTax.NONE ? BigDecimal.ZERO : Amounts.sum(order.getLines(), line -> taxOf(line, order.getCurrency()));
        var withheld = choice == DemoTax.IVA ? Amounts.round(Amounts.sum(order.getLines(), DemoOrderLine::getAmount).multiply(KEPT_BACK), order.getCurrency()) : BigDecimal.ZERO;
        order.addUp(tax, withheld, companies.currencyOf(TenantContext.current()));
    }

    private static BigDecimal taxOf(DemoOrderLine line, String currency) {
        return Amounts.round(line.getAmount().multiply(line.getVatPercent()).divide(HUNDRED), currency);
    }

    @Override
    public void check(DemoTax choice, Saving<DemoOrder> saving) {
        if (choice != DemoTax.NONE && saving.record().getTaxNumber() == null) {
            saving.wrong("taxNumber", FieldError.MISSING);
        }
    }
}
