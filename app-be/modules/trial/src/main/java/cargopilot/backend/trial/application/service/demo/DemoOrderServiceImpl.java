package cargopilot.backend.trial.application.service.demo;

import cargopilot.backend.common.logic.LogicOptionView;
import cargopilot.backend.common.paging.PageQuery;
import cargopilot.backend.common.paging.PageResult;
import cargopilot.backend.common.persistence.BaseEntity;
import cargopilot.backend.common.saving.Crud;
import cargopilot.backend.common.saving.table.TableChanges;
import cargopilot.backend.common.tenancy.TenantContext;
import cargopilot.backend.common.tenancy.port.TenantRegistry;
import cargopilot.backend.trial.application.dto.DemoOrderChanges;
import cargopilot.backend.trial.application.dto.DemoOrderRequest;
import cargopilot.backend.trial.application.dto.DemoOrderResponse;
import cargopilot.backend.trial.application.mapper.DemoOrderMapper;
import cargopilot.backend.trial.application.port.in.DemoOrderService;
import cargopilot.backend.trial.application.port.out.DemoOrderStore;
import cargopilot.backend.trial.application.port.out.DemoTaskStore;
import cargopilot.backend.trial.application.service.demo.action.CancelOrder;
import cargopilot.backend.trial.application.service.demo.action.ConfirmOrder;
import cargopilot.backend.trial.application.service.demo.action.IssueOrder;
import cargopilot.backend.trial.application.service.demo.action.OrderAction;
import cargopilot.backend.trial.application.service.demo.save.DemoOrderSave;
import cargopilot.backend.trial.application.service.demo.util.DemoChoices;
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

    private final Crud crud;
    private final DemoOrderSave steps;
    private final ConfirmOrder confirm;
    private final IssueOrder issue;
    private final CancelOrder cancel;
    private final DemoChoices choices;

    DemoOrderServiceImpl(DemoOrderStore orders, DemoTaskStore tasks, DemoOrderMapper mapper, TenantRegistry companies, Crud crud, DemoOrderSave steps,
            ConfirmOrder confirm, IssueOrder issue, CancelOrder cancel, DemoChoices choices) {
        this.orders = orders;
        this.tasks = tasks;
        this.mapper = mapper;
        this.companies = companies;
        this.crud = crud;
        this.steps = steps;
        this.confirm = confirm;
        this.issue = issue;
        this.cancel = cancel;
        this.choices = choices;
    }

    @Override
    public PageResult<DemoOrderResponse> list(PageQuery query) {
        var page = orders.search(query.like(), query.toPageable(NEWEST_FIRST));
        return PageResult.of(query, page, answers(page.getContent()));
    }

    @Override
    @Transactional
    public DemoOrderResponse create(DemoOrderRequest body) {
        return answers(List.of(crud.create(steps, body))).getFirst();
    }

    @Override
    @Transactional
    public DemoOrderResponse update(long id, DemoOrderRequest body) {
        return answers(List.of(crud.update(steps, id, body.version(), body))).getFirst();
    }

    @Override
    @Transactional
    public void delete(long id, int version) {
        crud.delete(steps, id, version);
    }

    @Override
    @Transactional
    public DemoOrderResponse confirm(long id, int version) {
        return run(confirm, id, version);
    }

    @Override
    @Transactional
    public DemoOrderResponse issue(long id, int version) {
        return run(issue, id, version);
    }

    @Override
    @Transactional
    public DemoOrderResponse cancel(long id, int version) {
        return run(cancel, id, version);
    }

    @Override
    @Transactional
    public List<DemoOrderResponse> save(DemoOrderChanges body) {
        return answers(crud.saveTable(steps, new TableChanges<>(List.of(), body.changed())));
    }

    @Override
    public List<LogicOptionView> options(Locale locale) {
        return choices.toTry(locale);
    }

    private DemoOrderResponse run(OrderAction action, long id, int version) {
        return answers(List.of(crud.run(action, id, version))).getFirst();
    }

    /** With what the options hide taken out. */
    private List<DemoOrderResponse> answers(List<DemoOrder> orders) {
        var counted = tasksOf(orders);
        return crud.view(steps, orders, order -> answer(order, counted));
    }

    private DemoOrderResponse answer(DemoOrder order, Map<Long, Long> tasks) {
        return mapper.toResponse(order, companies.currencyOf(TenantContext.current()), tasks.getOrDefault(order.getId(), 0L), order.getCurrency());
    }

    /** How many each order has. */
    private Map<Long, Long> tasksOf(List<DemoOrder> of) {
        return tasks.findByOrderIdIn(of.stream().map(BaseEntity::getId).toList()).stream().collect(Collectors.groupingBy(DemoTask::getOrderId, Collectors.counting()));
    }
}
