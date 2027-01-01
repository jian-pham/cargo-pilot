package cargopilot.backend.trial.application.service.demo.step;

import cargopilot.backend.common.logic.LogicOption;
import cargopilot.backend.common.saving.step.OptStep;
import cargopilot.backend.common.saving.step.Saving;
import cargopilot.backend.common.saving.step.ViewStep;
import cargopilot.backend.trial.application.dto.DemoOrderResponse;
import cargopilot.backend.trial.application.mapper.DemoOrderMapper;
import cargopilot.backend.trial.domain.model.DemoLogic;
import cargopilot.backend.trial.domain.model.DemoNote;
import cargopilot.backend.trial.domain.model.DemoOrder;
import org.springframework.stereotype.Component;

/** demo.note: whether the note is told when an order is read. */
@Component
public class NoteStep implements OptStep<DemoOrder, DemoNote>, ViewStep<DemoOrder, DemoOrderResponse, DemoNote> {
    /** The note as it is stored. */
    public record Stored(String note) {}

    private final DemoOrderMapper mapper;

    NoteStep(DemoOrderMapper mapper) {
        this.mapper = mapper;
    }

    @Override
    public LogicOption<DemoNote> option() {
        return DemoLogic.NOTE;
    }

    @Override
    public DemoOrderResponse view(DemoNote choice, DemoOrder order, DemoOrderResponse answer) {
        return switch (choice) {
            case SHOWN -> answer;
            case HIDDEN -> mapper.withoutNote(answer);
        };
    }

    /** Whoever saves never saw the note, so an empty one is no wish to delete it. A new text takes its place. */
    @Override
    public void before(DemoNote choice, Saving<DemoOrder> saving) {
        if (choice == DemoNote.HIDDEN && !saving.added() && saving.record().getNote() == null) {
            saving.record().setNote(saving.stored(Stored.class).note());
        }
    }
}
