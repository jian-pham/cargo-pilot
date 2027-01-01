package cargopilot.backend.trial.application.service.demo.util;

import cargopilot.backend.common.persistence.BaseEntity;
import cargopilot.backend.common.saving.step.Answers;
import cargopilot.backend.common.tenancy.TenantContext;
import cargopilot.backend.common.tenancy.port.TenantRegistry;
import cargopilot.backend.trial.application.dto.DemoOrderResponse;
import cargopilot.backend.trial.application.mapper.DemoOrderMapper;
import cargopilot.backend.trial.application.port.out.DemoTaskStore;
import cargopilot.backend.trial.domain.model.DemoOrder;
import cargopilot.backend.trial.domain.model.DemoTask;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;
import org.springframework.stereotype.Component;

/** What is told about orders: also how many tasks each has, and amounts in the currency of the company. The gate takes out what an option hides. */
@Component
public class DemoOrderAnswers implements Answers<DemoOrder, DemoOrderResponse> {
    private final DemoTaskStore tasks;
    private final DemoOrderMapper mapper;
    private final TenantRegistry companies;

    DemoOrderAnswers(DemoTaskStore tasks, DemoOrderMapper mapper, TenantRegistry companies) {
        this.tasks = tasks;
        this.mapper = mapper;
        this.companies = companies;
    }

    @Override
    public DemoOrderResponse one(DemoOrder order) {
        return all(List.of(order)).getFirst();
    }

    @Override
    public List<DemoOrderResponse> all(List<DemoOrder> orders) {
        var taskCounts = countTasks(orders);
        String localCurrency = companies.currencyOf(TenantContext.current());
        return orders.stream().map(order -> mapper.toResponse(order, localCurrency, taskCounts.getOrDefault(order.getId(), 0L), order.getCurrency())).toList();
    }

    /** By the id of the order. One query for all of them; an order without a task is not in it. */
    private Map<Long, Long> countTasks(List<DemoOrder> orders) {
        return tasks.findByOrderIdIn(orders.stream().map(BaseEntity::getId).toList()).stream().collect(Collectors.groupingBy(DemoTask::getOrderId, Collectors.counting()));
    }
}
