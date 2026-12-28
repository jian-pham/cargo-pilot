package dev.cargopilot.trial.config;

import dev.cargopilot.common.logic.ModuleLogic;
import dev.cargopilot.common.tenancy.ModuleSchema;
import dev.cargopilot.trial.domain.model.BillLogic;
import java.util.List;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/** A small bill to try logic options on (ADR 0036). It is no design of invoices, and can be deleted with its schema. */
@Configuration
class TrialModule {
    @Bean
    ModuleSchema trialSchema() {
        return new ModuleSchema("trial");
    }

    @Bean
    ModuleLogic trialLogic() {
        return new ModuleLogic(List.of(BillLogic.VAT, BillLogic.RATE_DATE, BillLogic.CREDIT, BillLogic.CREDIT_LIMIT));
    }
}
