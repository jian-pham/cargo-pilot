package cargopilot.backend.trial.application.service.bl.util;

import cargopilot.backend.common.saving.step.Answers;
import cargopilot.backend.common.tenancy.TenantContext;
import cargopilot.backend.common.tenancy.port.TenantRegistry;
import cargopilot.backend.trial.application.dto.DemoBlResponse;
import cargopilot.backend.trial.application.mapper.DemoBlMapper;
import cargopilot.backend.trial.domain.model.DemoBl;
import org.springframework.stereotype.Component;

/** What is told about a bill of lading, with its amounts in the currency of the company. */
@Component
public class DemoBlAnswers implements Answers<DemoBl, DemoBlResponse> {
    private final DemoBlMapper mapper;
    private final TenantRegistry companies;

    DemoBlAnswers(DemoBlMapper mapper, TenantRegistry companies) {
        this.mapper = mapper;
        this.companies = companies;
    }

    @Override
    public DemoBlResponse one(DemoBl bl) {
        return mapper.toResponse(bl, companies.currencyOf(TenantContext.current()));
    }
}
