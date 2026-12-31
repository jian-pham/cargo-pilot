package cargopilot.backend.trial.application.service.demo;

import cargopilot.backend.common.saving.OptStep;
import cargopilot.backend.common.saving.TableSteps;
import cargopilot.backend.trial.application.dto.DemoOrderRequest;
import cargopilot.backend.trial.application.mapper.DemoOrderMapper;
import cargopilot.backend.trial.application.port.out.DemoOrderStore;
import cargopilot.backend.trial.domain.model.DemoOrder;
import java.util.List;
import org.springframework.stereotype.Component;

/** Saves an order from a form or from the table. What companies do differently is all in {@link #options}. */
@Component
class DemoOrderSave implements TableSteps<DemoOrderRequest, DemoOrderRequest, DemoOrder> {
    private final DemoOrderStore orders;
    private final DemoOrderMapper mapper;
    private final DemoChoices choices;
    private final List<OptStep<DemoOrder, ?>> options;

    DemoOrderSave(DemoOrderStore orders, DemoOrderMapper mapper, DemoChoices choices, NumberStep number, PlaceStep place, CurrencyStep currency, TaxStep tax, LimitStep limit, NotifyStep notify, DeleteStep delete) {
        this.orders = orders;
        this.mapper = mapper;
        this.choices = choices;
        // The tax needs the currency, and the limit the total with its tax.
        this.options = List.of(number, place, currency, tax, limit, notify, delete);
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
    public DemoOrder create(DemoOrderRequest body) {
        var order = new DemoOrder(choices.of(body.tried()));
        mapper.update(order, body);
        return order;
    }

    @Override
    public void change(DemoOrder order, DemoOrderRequest body) {
        mapper.update(order, body);
    }

    @Override
    public List<OptStep<DemoOrder, ?>> options() {
        return options;
    }
}
