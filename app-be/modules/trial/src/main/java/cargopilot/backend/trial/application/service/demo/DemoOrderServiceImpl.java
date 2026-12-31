package cargopilot.backend.trial.application.service.demo;

import cargopilot.backend.common.logic.LogicOptionView;
import cargopilot.backend.common.paging.PageQuery;
import cargopilot.backend.common.paging.PageResult;
import cargopilot.backend.common.persistence.BaseEntity;
import cargopilot.backend.common.saving.Saves;
import cargopilot.backend.common.saving.TableChanges;
import cargopilot.backend.common.tenancy.TenantContext;
import cargopilot.backend.common.tenancy.port.TenantRegistry;
import cargopilot.backend.trial.application.dto.DemoOrderChanges;
import cargopilot.backend.trial.application.dto.DemoOrderRequest;
import cargopilot.backend.trial.application.dto.DemoOrderResponse;
import cargopilot.backend.trial.application.mapper.DemoOrderMapper;
import cargopilot.backend.trial.application.port.in.DemoOrderService;
import cargopilot.backend.trial.application.port.out.DemoOrderStore;
import cargopilot.backend.trial.application.port.out.DemoTaskStore;
import cargopilot.backend.trial.domain.model.DemoOrder;
import cargopilot.backend.trial.domain.model.DemoTask;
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
    public void delete(long id, int version) {
        saves.delete(steps, id, version);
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
