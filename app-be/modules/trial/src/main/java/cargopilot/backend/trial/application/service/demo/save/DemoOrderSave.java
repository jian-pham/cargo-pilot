package cargopilot.backend.trial.application.service.demo.save;

import cargopilot.backend.common.saving.lines.RecordLines;
import cargopilot.backend.common.saving.step.OptStep;
import cargopilot.backend.common.saving.step.Saving;
import cargopilot.backend.common.saving.table.TableSteps;
import cargopilot.backend.trial.application.dto.DemoOrderRequest;
import cargopilot.backend.trial.application.mapper.DemoOrderMapper;
import cargopilot.backend.trial.application.port.out.DemoOrderStore;
import cargopilot.backend.trial.application.service.demo.step.CurrencyStep;
import cargopilot.backend.trial.application.service.demo.step.DeleteStep;
import cargopilot.backend.trial.application.service.demo.step.ForeignStep;
import cargopilot.backend.trial.application.service.demo.step.LimitStep;
import cargopilot.backend.trial.application.service.demo.step.NoteStep;
import cargopilot.backend.trial.application.service.demo.step.NotifyStep;
import cargopilot.backend.trial.application.service.demo.step.NumberStep;
import cargopilot.backend.trial.application.service.demo.step.PlaceStep;
import cargopilot.backend.trial.application.service.demo.step.StoredOrder;
import cargopilot.backend.trial.application.service.demo.step.TaxStep;
import cargopilot.backend.trial.application.service.demo.util.DemoChoices;
import cargopilot.backend.trial.domain.model.DemoLogic;
import cargopilot.backend.trial.domain.model.DemoOrder;
import cargopilot.backend.trial.domain.model.DemoOrderLine;
import java.util.List;
import org.springframework.stereotype.Component;

/** Saves an order from a form or from the table. What companies do differently is all in {@link #options}. */
@Component
public class DemoOrderSave implements TableSteps<DemoOrderRequest, DemoOrderRequest, DemoOrder> {
    public static final String STATE = "state";
    public static final String WRONG_STATE = "wrongState";

    private final DemoOrderStore orders;
    private final DemoOrderMapper mapper;
    private final DemoChoices choices;
    private final List<OptStep<DemoOrder, ?>> options;

    DemoOrderSave(DemoOrderStore orders, DemoOrderMapper mapper, DemoChoices choices, NoteStep note, NumberStep number, PlaceStep place, CurrencyStep currency, ForeignStep foreign, TaxStep tax,
            LimitStep limit, NotifyStep notify, DeleteStep delete) {
        this.orders = orders;
        this.mapper = mapper;
        this.choices = choices;
        // Only which there are. In which order they run is set for each company, and a step says itself what it needs.
        this.options = List.of(note, number, place, currency, foreign, tax, limit, notify, delete);
    }

    @Override
    public String name() {
        return "demo order";
    }

    @Override
    public DemoOrderStore repository() {
        return orders;
    }

    @Override
    public Object remember(DemoOrder order) {
        return StoredOrder.of(order);
    }

    @Override
    public DemoOrder create(DemoOrderRequest body) {
        var order = new DemoOrder(choices.of(DemoLogic.ALL, body.tried()));
        fill(order, body);
        return order;
    }

    @Override
    public void change(DemoOrder order, DemoOrderRequest body) {
        fill(order, body);
    }

    private void fill(DemoOrder order, DemoOrderRequest body) {
        mapper.update(order, body);
        RecordLines.merge("lines", order, order.getLines(), body.lines(), DemoOrderLine::new, mapper::updateLine);
    }

    /** The state is changed by actions only, so it is the stored one. */
    @Override
    public void check(Saving<DemoOrder> saving) {
        requireOpen(saving);
    }

    @Override
    public void checkDelete(Saving<DemoOrder> saving) {
        requireOpen(saving);
    }

    private static void requireOpen(Saving<DemoOrder> saving) {
        if (!saving.record().getState().isOpen()) {
            saving.wrong(STATE, WRONG_STATE);
        }
    }

    @Override
    public List<OptStep<DemoOrder, ?>> options() {
        return options;
    }
}
