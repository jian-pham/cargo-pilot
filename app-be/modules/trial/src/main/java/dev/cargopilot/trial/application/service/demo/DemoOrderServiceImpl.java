package dev.cargopilot.trial.application.service.demo;

import dev.cargopilot.common.logic.LogicOptionView;
import dev.cargopilot.common.paging.PageQuery;
import dev.cargopilot.common.paging.PageResult;
import dev.cargopilot.common.persistence.BaseEntity;
import dev.cargopilot.common.saving.Saves;
import dev.cargopilot.common.saving.TableChanges;
import dev.cargopilot.common.tenancy.TenantContext;
import dev.cargopilot.common.tenancy.port.TenantRegistry;
import dev.cargopilot.trial.application.dto.DemoOrderChanges;
import dev.cargopilot.trial.application.dto.DemoOrderRequest;
import dev.cargopilot.trial.application.dto.DemoOrderResponse;
import dev.cargopilot.trial.application.mapper.DemoOrderMapper;
import dev.cargopilot.trial.application.port.in.DemoOrderService;
import dev.cargopilot.trial.application.port.out.DemoOrderStore;
import dev.cargopilot.trial.application.port.out.DemoTaskStore;
import dev.cargopilot.trial.domain.model.DemoOrder;
import dev.cargopilot.trial.domain.model.DemoTask;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.stream.Collectors;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
class DemoOrderServiceImpl implements DemoOrderService {
    private static final Sort NEWEST_FIRST = Sort.by("id").descending();

    private final DemoOrderStore orders;
    private final DemoTaskStore tasks;
    private final DemoOrderMapper mapper;
    private final TenantRegistry companies;
    private final Saves saves;
    private final DemoOrderSave steps;
    private final DemoChoices choices;

    DemoOrderServiceImpl(DemoOrderStore orders, DemoTaskStore tasks, DemoOrderMapper mapper, TenantRegistry companies, Saves saves, DemoOrderSave steps, DemoChoices choices) {
        this.orders = orders;
        this.tasks = tasks;
        this.mapper = mapper;
        this.companies = companies;
        this.saves = saves;
        this.steps = steps;
        this.choices = choices;
    }

    @Override
    public PageResult<DemoOrderResponse> list(PageQuery query) {
        var page = orders.search(query.like(), query.toPageable(NEWEST_FIRST));
        var counted = tasksOf(page.getContent());
        return PageResult.of(query, page, order -> answer(order, counted));
    }

    @Override
    @Transactional
    public DemoOrderResponse create(DemoOrderRequest body) {
        return answers(List.of(saves.create(steps, body))).getFirst();
    }

    @Override
    @Transactional
    public DemoOrderResponse update(long id, DemoOrderRequest body) {
        return answers(List.of(saves.change(steps, id, body.version(), body))).getFirst();
    }

    @Override
    @Transactional
    public List<DemoOrderResponse> save(DemoOrderChanges body) {
        return answers(saves.saveTable(steps, new TableChanges<>(List.of(), body.changed())));
    }

    @Override
    public List<LogicOptionView> options(Locale locale) {
        return choices.toTry(locale);
    }

    private List<DemoOrderResponse> answers(List<DemoOrder> saved) {
        var counted = tasksOf(saved);
        return saved.stream().map(order -> answer(order, counted)).toList();
    }

    private DemoOrderResponse answer(DemoOrder order, Map<Long, Long> tasks) {
        return mapper.toResponse(order, companies.currencyOf(TenantContext.current()), tasks.getOrDefault(order.getId(), 0L), order.getCurrency());
    }

    /** How many each order has. */
    private Map<Long, Long> tasksOf(List<DemoOrder> of) {
        return tasks.findByOrderIdIn(of.stream().map(BaseEntity::getId).toList()).stream().collect(Collectors.groupingBy(DemoTask::getOrderId, Collectors.counting()));
    }
}
