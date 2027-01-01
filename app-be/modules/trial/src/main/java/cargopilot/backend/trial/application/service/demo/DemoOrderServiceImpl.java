package cargopilot.backend.trial.application.service.demo;

import cargopilot.backend.common.logic.LogicOptionView;
import cargopilot.backend.common.paging.PageQuery;
import cargopilot.backend.common.paging.PageResult;
import cargopilot.backend.common.saving.RecordGate;
import cargopilot.backend.common.saving.table.TableChanges;
import cargopilot.backend.trial.application.dto.DemoOrderChanges;
import cargopilot.backend.trial.application.dto.DemoOrderRequest;
import cargopilot.backend.trial.application.dto.DemoOrderResponse;
import cargopilot.backend.trial.application.port.in.DemoOrderService;
import cargopilot.backend.trial.application.port.out.DemoOrderStore;
import cargopilot.backend.trial.application.service.demo.action.CancelOrder;
import cargopilot.backend.trial.application.service.demo.action.ConfirmOrder;
import cargopilot.backend.trial.application.service.demo.action.IssueOrder;
import cargopilot.backend.trial.application.service.demo.action.OrderAction;
import cargopilot.backend.trial.application.service.demo.save.DemoOrderSave;
import cargopilot.backend.trial.application.service.demo.util.DemoChoices;
import java.util.List;
import java.util.Locale;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
class DemoOrderServiceImpl implements DemoOrderService {
    private static final Sort NEWEST_FIRST = Sort.by("id").descending();

    private final DemoOrderStore orders;
    private final DemoOrderAnswers answers;

    private final RecordGate gate;
    private final DemoOrderSave steps;
    private final ConfirmOrder confirm;
    private final IssueOrder issue;
    private final CancelOrder cancel;
    private final DemoChoices choices;

    DemoOrderServiceImpl(DemoOrderStore orders, DemoOrderAnswers answers, RecordGate gate, DemoOrderSave steps, ConfirmOrder confirm, IssueOrder issue, CancelOrder cancel,
            DemoChoices choices) {
        this.orders = orders;
        this.answers = answers;
        this.gate = gate;
        this.steps = steps;
        this.confirm = confirm;
        this.issue = issue;
        this.cancel = cancel;
        this.choices = choices;
    }

    @Override
    public PageResult<DemoOrderResponse> list(PageQuery query) {
        var page = orders.search(query.like(), query.toPageable(NEWEST_FIRST));
        return PageResult.of(query, page, answers.all(page.getContent()));
    }

    @Override
    @Transactional
    public DemoOrderResponse create(DemoOrderRequest body) {
        return answers.one(gate.create(steps, body));
    }

    @Override
    @Transactional
    public DemoOrderResponse update(long id, DemoOrderRequest body) {
        return answers.one(gate.update(steps, id, body.version(), body));
    }

    @Override
    @Transactional
    public void delete(long id, int version) {
        gate.delete(steps, id, version);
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
        return answers.all(gate.saveTable(steps, new TableChanges<>(List.of(), body.changed())));
    }

    @Override
    public List<LogicOptionView> options(Locale locale) {
        return choices.toTry(locale);
    }

    private DemoOrderResponse run(OrderAction action, long id, int version) {
        return answers.one(gate.run(action, id, version));
    }
}
