package cargopilot.backend.trial.application.service.demo;

import cargopilot.backend.common.persistence.BaseEntity;
import cargopilot.backend.common.saving.RecordGate;
import cargopilot.backend.common.tenancy.TenantContext;
import cargopilot.backend.common.tenancy.port.TenantRegistry;
import cargopilot.backend.trial.application.dto.DemoOrderResponse;
import cargopilot.backend.trial.application.mapper.DemoOrderMapper;
import cargopilot.backend.trial.application.port.out.DemoTaskStore;
import cargopilot.backend.trial.application.service.demo.save.DemoOrderSave;
import cargopilot.backend.trial.domain.model.DemoOrder;
import cargopilot.backend.trial.domain.model.DemoTask;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;
import org.springframework.stereotype.Component;

/** What is told about orders. Everybody who shows one asks here, so that what an option hides is hidden everywhere. */
@Component
class DemoOrderAnswers {
    private final RecordGate gate;
    private final DemoOrderSave steps;
    private final DemoTaskStore tasks;
    private final DemoOrderMapper mapper;
    private final TenantRegistry companies;

    DemoOrderAnswers(RecordGate gate, DemoOrderSave steps, DemoTaskStore tasks, DemoOrderMapper mapper, TenantRegistry companies) {
        this.gate = gate;
        this.steps = steps;
        this.tasks = tasks;
        this.mapper = mapper;
        this.companies = companies;
    }

    DemoOrderResponse one(DemoOrder order) {
        return all(List.of(order)).getFirst();
    }

    /** In their order. */
    List<DemoOrderResponse> all(List<DemoOrder> orders) {
        var taskCounts = countTasks(orders);
        String localCurrency = companies.currencyOf(TenantContext.current());
        return gate.view(steps, orders, order -> mapper.toResponse(order, localCurrency, taskCounts.getOrDefault(order.getId(), 0L), order.getCurrency()));
    }

    /** By the id of the order. One query for all of them; an order without a task is not in it. */
    private Map<Long, Long> countTasks(List<DemoOrder> orders) {
        return tasks.findByOrderIdIn(orders.stream().map(BaseEntity::getId).toList()).stream().collect(Collectors.groupingBy(DemoTask::getOrderId, Collectors.counting()));
    }
}
