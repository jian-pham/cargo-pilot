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
import cargopilot.backend.trial.application.service.demo.util.DemoOrderAnswers;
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
    private final DemoOrderSteps steps;

    DemoOrderServiceImpl(DemoOrderStore orders, DemoOrderAnswers answers, RecordGate gate, DemoOrderSteps steps) {
        this.orders = orders;
        this.answers = answers;
        this.gate = gate;
        this.steps = steps;
    }

    @Override
    public PageResult<DemoOrderResponse> list(PageQuery query) {
        var page = orders.search(query.like(), query.toPageable(NEWEST_FIRST));
        return PageResult.of(query, page, gate.view(steps.save(), page.getContent(), answers));
    }

    @Override
    @Transactional
    public DemoOrderResponse create(DemoOrderRequest body) {
        return gate.create(steps.save(), body, answers);
    }

    @Override
    @Transactional
    public DemoOrderResponse update(long id, DemoOrderRequest body) {
        return gate.update(steps.save(), id, body.version(), body, answers);
    }

    @Override
    @Transactional
    public void delete(long id, int version) {
        gate.delete(steps.save(), id, version);
    }

    @Override
    @Transactional
    public DemoOrderResponse confirm(long id, int version) {
        return gate.run(steps.confirm(), id, version, answers);
    }

    @Override
    @Transactional
    public DemoOrderResponse issue(long id, int version) {
        return gate.run(steps.issue(), id, version, answers);
    }

    @Override
    @Transactional
    public DemoOrderResponse cancel(long id, int version) {
        return gate.run(steps.cancel(), id, version, answers);
    }

    @Override
    @Transactional
    public List<DemoOrderResponse> save(DemoOrderChanges body) {
        return gate.saveTable(steps.save(), new TableChanges<>(List.of(), body.changed()), answers);
    }

    @Override
    public List<LogicOptionView> options(Locale locale) {
        return steps.optionsToTry(locale);
    }
}
