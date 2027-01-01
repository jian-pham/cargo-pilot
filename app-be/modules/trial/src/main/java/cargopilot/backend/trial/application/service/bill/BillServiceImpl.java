package cargopilot.backend.trial.application.service.bill;

import cargopilot.backend.common.history.ChangeResponse;
import cargopilot.backend.common.history.History;
import cargopilot.backend.common.paging.PageQuery;
import cargopilot.backend.common.paging.PageResult;
import cargopilot.backend.common.saving.RecordGate;
import cargopilot.backend.master.api.PartnerLookup;
import cargopilot.backend.trial.application.dto.BillRequest;
import cargopilot.backend.trial.application.dto.BillResponse;
import cargopilot.backend.trial.application.dto.BillStart;
import cargopilot.backend.trial.application.dto.CustomerChoice;
import cargopilot.backend.trial.application.port.in.BillService;
import cargopilot.backend.trial.application.port.out.BillStore;
import cargopilot.backend.trial.application.service.bill.save.BillSave;
import cargopilot.backend.trial.application.service.bill.util.BillAnswers;
import cargopilot.backend.trial.domain.model.Bill;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
class BillServiceImpl implements BillService {
    private static final Sort NEWEST_FIRST = Sort.by("id").descending();

    private final BillStore bills;
    private final PartnerLookup partners;
    private final History history;
    private final RecordGate gate;
    private final BillSave steps;
    private final BillAnswers answers;

    BillServiceImpl(BillStore bills, PartnerLookup partners, History history, RecordGate gate, BillSave steps, BillAnswers answers) {
        this.bills = bills;
        this.partners = partners;
        this.history = history;
        this.gate = gate;
        this.steps = steps;
        this.answers = answers;
    }

    @Override
    public PageResult<BillResponse> list(PageQuery query) {
        return answers.page(query, bills.search(query.like(), query.toPageable(NEWEST_FIRST)));
    }

    @Override
    public BillStart start() {
        return answers.start();
    }

    @Override
    public PageResult<CustomerChoice> customers(PageQuery query) {
        var found = partners.choices(query);
        var choices = found.items().stream().map(one -> new CustomerChoice(one.id(), one.code(), one.name())).toList();
        return new PageResult<>(choices, found.page(), found.size(), found.total());
    }

    @Override
    public BillResponse get(long id) {
        return answers.one(steps.find(id));
    }

    @Override
    public PageResult<ChangeResponse> history(long id, PageQuery query) {
        return history.changesOf(Bill.class, steps.find(id).getId(), query);
    }

    @Override
    @Transactional
    public BillResponse create(BillRequest body) {
        return answers.one(gate.create(steps, body));
    }

    @Override
    @Transactional
    public BillResponse update(long id, BillRequest body) {
        return answers.one(gate.update(steps, id, body.version(), body));
    }
}
