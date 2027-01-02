package cargopilot.backend.trial.application.service.bl;

import cargopilot.backend.common.logic.LogicOptionView;
import cargopilot.backend.common.paging.PageQuery;
import cargopilot.backend.common.paging.PageResult;
import cargopilot.backend.common.saving.RecordGate;
import cargopilot.backend.trial.application.dto.DemoBlChargeChoice;
import cargopilot.backend.trial.application.dto.DemoBlRequest;
import cargopilot.backend.trial.application.dto.DemoBlResponse;
import cargopilot.backend.trial.application.mapper.DemoBlMapper;
import cargopilot.backend.trial.application.port.in.DemoBlService;
import cargopilot.backend.trial.application.port.out.DemoBlStore;
import cargopilot.backend.trial.application.service.bl.save.DemoBlSave;
import cargopilot.backend.trial.application.service.bl.util.DemoBlAnswers;
import cargopilot.backend.trial.application.service.demo.util.DemoChoices;
import cargopilot.backend.trial.domain.model.DemoBlChargeCode;
import cargopilot.backend.trial.domain.model.DemoBlLogic;
import java.util.List;
import java.util.Locale;
import java.util.stream.Stream;
import org.springframework.context.MessageSource;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
class DemoBlServiceImpl implements DemoBlService {
    private static final Sort NEWEST_FIRST = Sort.by("id").descending();

    private final DemoBlStore bls;
    private final DemoBlAnswers answers;
    private final DemoChoices choices;
    private final RecordGate gate;
    private final DemoBlSave steps;
    private final DemoBlMapper mapper;
    private final MessageSource texts;

    DemoBlServiceImpl(DemoBlStore bls, DemoBlAnswers answers, DemoChoices choices, RecordGate gate, DemoBlSave steps, DemoBlMapper mapper, MessageSource texts) {
        this.bls = bls;
        this.answers = answers;
        this.choices = choices;
        this.gate = gate;
        this.steps = steps;
        this.mapper = mapper;
        this.texts = texts;
    }

    @Override
    public PageResult<DemoBlResponse> list(PageQuery query) {
        var page = bls.search(query.like(), query.toPageable(NEWEST_FIRST));
        return PageResult.of(query, page, gate.view(steps, page.getContent(), answers));
    }

    @Override
    public DemoBlResponse get(long id) {
        return gate.view(steps, steps.find(id), answers);
    }

    @Override
    @Transactional
    public DemoBlResponse create(DemoBlRequest body) {
        return gate.create(steps, body, answers);
    }

    @Override
    @Transactional
    public DemoBlResponse update(long id, DemoBlRequest body) {
        return gate.update(steps, id, body.version(), body, answers);
    }

    @Override
    @Transactional
    public void delete(long id, int version) {
        gate.delete(steps, id, version);
    }

    @Override
    public List<LogicOptionView> options(Locale locale) {
        return choices.toTry(DemoBlLogic.ALL, locale);
    }

    @Override
    public List<DemoBlChargeChoice> charges(Locale locale) {
        return Stream.of(DemoBlChargeCode.values()).map(charge -> mapper.toChoice(charge, texts.getMessage("charge.bl." + charge, null, locale))).toList();
    }
}
