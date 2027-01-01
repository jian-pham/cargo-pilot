package cargopilot.backend.trial.config;

import cargopilot.backend.common.logic.LogicOption;
import cargopilot.backend.common.logic.ModuleLogic;
import cargopilot.backend.common.tenancy.ModuleSchema;
import cargopilot.backend.trial.domain.model.BillLogic;
import cargopilot.backend.trial.domain.model.DemoBlLogic;
import cargopilot.backend.trial.domain.model.DemoLogic;
import java.util.List;
import java.util.stream.Stream;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/** Small screens to try logic options on (ADR 0036, 0038). They are no design of the product, and can be deleted with their schema. */
@Configuration
class TrialModule {
    @Bean
    ModuleSchema trialSchema() {
        return new ModuleSchema("trial");
    }

    @Bean
    ModuleLogic trialLogic() {
        List<LogicOption<?>> bills = List.of(BillLogic.VAT, BillLogic.RATE_DATE, BillLogic.CREDIT, BillLogic.CREDIT_LIMIT);
        return new ModuleLogic(Stream.of(bills, DemoLogic.ALL, DemoBlLogic.ALL).flatMap(List::stream).toList());
    }
}
