package dev.cargopilot.catalog.entity;

import dev.cargopilot.common.persistence.BaseEntity;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Table;

/** Who signs the contract. One customer may have several companies. */
@Entity
@Table(schema = "catalog")
public class Customer extends BaseEntity {
    public enum State { ACTIVE, SUSPENDED }

    private String code;
    private String name;
    private String contact;

    @Enumerated(EnumType.STRING)
    private State state = State.ACTIVE;

    protected Customer() {}

    public Customer(String code, String name, String contact) {
        this.code = code;
        this.name = name;
        this.contact = contact;
    }

    public String getCode() {
        return code;
    }

    public String getName() {
        return name;
    }

    public String getContact() {
        return contact;
    }

    public State getState() {
        return state;
    }
}
