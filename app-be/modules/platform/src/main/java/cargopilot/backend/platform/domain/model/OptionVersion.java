package cargopilot.backend.platform.domain.model;

import cargopilot.backend.common.history.NotInHistory;
import cargopilot.backend.common.persistence.BaseEntity;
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
