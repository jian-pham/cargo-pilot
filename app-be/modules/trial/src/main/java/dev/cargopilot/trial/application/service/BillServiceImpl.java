package dev.cargopilot.trial.application.service;

import dev.cargopilot.common.history.ChangeResponse;
import dev.cargopilot.common.history.History;
import dev.cargopilot.common.paging.PageQuery;
import dev.cargopilot.common.paging.PageResult;
import dev.cargopilot.common.saving.Saves;
import dev.cargopilot.master.api.PartnerLookup;
import dev.cargopilot.trial.application.dto.BillRequest;
import dev.cargopilot.trial.application.dto.BillResponse;
import dev.cargopilot.trial.application.dto.BillStart;
import dev.cargopilot.trial.application.dto.CustomerChoice;
import dev.cargopilot.trial.application.port.in.BillService;
import dev.cargopilot.trial.application.port.out.BillStore;
import dev.cargopilot.trial.domain.model.Bill;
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
    private final Saves saves;
    private final BillSave steps;
    private final BillAnswers answers;

    BillServiceImpl(BillStore bills, PartnerLookup partners, History history, Saves saves, BillSave steps, BillAnswers answers) {
        this.bills = bills;
        this.partners = partners;
        this.history = history;
        this.saves = saves;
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
        return answers.one(saves.create(steps, body));
    }

    @Override
    @Transactional
    public BillResponse update(long id, BillRequest body) {
        return answers.one(saves.change(steps, id, body.version(), body));
    }
}
