package dev.cargopilot.platform.entity;

import dev.cargopilot.common.history.NotInHistory;
import dev.cargopilot.common.persistence.BaseEntity;
import dev.cargopilot.platform.constant.BackupKind;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Table;
import java.time.LocalDate;
import org.hibernate.annotations.ColumnTransformer;

/** All options of the company at one moment. Not in the history, which would keep each of them for ever. */
@Entity
@Table(schema = "platform")
@NotInHistory
public class OptionBackup extends BaseEntity {
    @Enumerated(EnumType.STRING)
    private BackupKind kind;
    /** The first day of the week or month that had ended. */
    private LocalDate period;
    /** An OptionFile as JSON. */
    @ColumnTransformer(write = "?::jsonb")
    private String content;

    protected OptionBackup() {}

    public OptionBackup(BackupKind kind, LocalDate period, String content) {
        this.kind = kind;
        this.period = period;
        this.content = content;
    }

    public BackupKind getKind() {
        return kind;
    }

    public LocalDate getPeriod() {
        return period;
    }

    public String getContent() {
        return content;
    }
}
