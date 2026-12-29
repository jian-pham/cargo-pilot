package dev.cargopilot.trial.application.service.demo;

import dev.cargopilot.common.error.FieldError;
import dev.cargopilot.common.logic.LogicOption;
import dev.cargopilot.common.saving.OptStep;
import dev.cargopilot.common.saving.Saving;
import dev.cargopilot.common.tenancy.TenantContext;
import dev.cargopilot.common.tenancy.port.TenantRegistry;
import dev.cargopilot.trial.domain.model.Amounts;
import dev.cargopilot.trial.domain.model.BillLine;
import dev.cargopilot.trial.domain.model.DemoLogic;
import dev.cargopilot.trial.domain.model.DemoOrder;
import dev.cargopilot.trial.domain.model.DemoTax;
import java.math.BigDecimal;
import org.springframework.stereotype.Component;

/** demo.tax: no tax, one that is added, or one that is added while a part is kept back. The percentages are made up. */
@Component
class TaxStep implements OptStep<DemoOrder, DemoTax> {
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
    public void before(DemoTax choice, Saving<DemoOrder> saving) {
        var order = saving.record();
        if (choice == DemoTax.NONE) {
            order.setTaxNumber(null);
        }
        if (!order.canAddUp()) {
            return;
        }
        var tax = choice == DemoTax.NONE ? BigDecimal.ZERO : Amounts.sum(order.getLines(), line -> taxOf(line, order.getCurrency()));
        var withheld = choice == DemoTax.IVA ? Amounts.round(Amounts.sum(order.getLines(), BillLine::amount).multiply(KEPT_BACK), order.getCurrency()) : BigDecimal.ZERO;
        order.addUp(tax, withheld, companies.currencyOf(TenantContext.current()));
    }

    private static BigDecimal taxOf(BillLine line, String currency) {
        return Amounts.round(line.amount().multiply(line.vatPercent()).divide(HUNDRED), currency);
    }

    @Override
    public void check(DemoTax choice, Saving<DemoOrder> saving) {
        if (choice != DemoTax.NONE && saving.record().getTaxNumber() == null) {
            saving.wrong("taxNumber", FieldError.MISSING);
        }
    }
}
