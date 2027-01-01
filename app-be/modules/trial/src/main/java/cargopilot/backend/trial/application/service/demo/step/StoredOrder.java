package cargopilot.backend.trial.application.service.demo.step;

import cargopilot.backend.trial.domain.model.DemoOrder;
import java.math.BigDecimal;

/** What the steps must know of an order as it was before this save. There is none for a new order and for an action. */
public record StoredOrder(String note, BigDecimal localTotal) {
    public static StoredOrder of(DemoOrder order) {
        return new StoredOrder(order.getNote(), order.getLocalTotal());
    }
}
