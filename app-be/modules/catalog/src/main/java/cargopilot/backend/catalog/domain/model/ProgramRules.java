package cargopilot.backend.catalog.domain.model;

import cargopilot.backend.common.persistence.BaseEntity;
import cargopilot.backend.common.rules.RuleSet;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import org.hibernate.annotations.Immutable;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

/** One saved version of all rules of a program. The base columns say who and when. */
@Entity
@Table(schema = "catalog")
@Immutable
public class ProgramRules extends BaseEntity {
    private Long programId;
    private int number;

    @JdbcTypeCode(SqlTypes.JSON)
    private RuleSet rules;

    protected ProgramRules() {}

    public ProgramRules(Long programId, int number, RuleSet rules) {
        this.programId = programId;
        this.number = number;
        this.rules = rules;
    }

    public Long getProgramId() {
        return programId;
    }

    public int getNumber() {
        return number;
    }

    public RuleSet getRules() {
        return rules;
    }
}
