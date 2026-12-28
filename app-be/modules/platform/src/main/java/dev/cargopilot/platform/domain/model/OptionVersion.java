package dev.cargopilot.platform.domain.model;

import dev.cargopilot.common.history.NotInHistory;
import dev.cargopilot.common.persistence.BaseEntity;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;

/** The one row that counts the changes of the options of the company. The history has the changes themselves. */
@Entity
@Table(schema = "platform")
@NotInHistory
public class OptionVersion extends BaseEntity {
    private int number;

    protected OptionVersion() {}

    public int getNumber() {
        return number;
    }

    public void next() {
        number++;
    }
}
