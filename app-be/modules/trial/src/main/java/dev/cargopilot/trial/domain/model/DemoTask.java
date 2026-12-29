package dev.cargopilot.trial.domain.model;

import dev.cargopilot.common.history.RecordCode;
import dev.cargopilot.common.persistence.BaseEntity;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;

/** Something for the accountant to do about an order. A second record, written by the save of the first. */
@Entity
@Table(schema = "trial")
public class DemoTask extends BaseEntity {
    private Long orderId;

    @RecordCode
    private String orderNumber;

    protected DemoTask() {}

    public DemoTask(long orderId, String orderNumber) {
        this.orderId = orderId;
        this.orderNumber = orderNumber;
    }

    public Long getOrderId() {
        return orderId;
    }

    public String getOrderNumber() {
        return orderNumber;
    }
}
