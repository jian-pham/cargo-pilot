package dev.cargopilot.catalog.entity;

import dev.cargopilot.catalog.constant.CustomerState;
import dev.cargopilot.common.persistence.BaseEntity;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Table;

/** Who signs the contract. One customer may have several companies. */
@Entity
@Table(schema = "catalog")
public class Customer extends BaseEntity {
    private String code;
    private String name;
    private String contact;

    @Enumerated(EnumType.STRING)
    private CustomerState state = CustomerState.ACTIVE;

    protected Customer() {}

    public Customer(String code, String name, String contact) {
        this.code = code;
        this.name = name;
        this.contact = contact;
    }

    public void rename(String name, String contact) {
        this.name = name;
        this.contact = contact;
    }

    public void suspend() {
        state = CustomerState.SUSPENDED;
    }

    public void activate() {
        state = CustomerState.ACTIVE;
    }

    public boolean isActive() {
        return state == CustomerState.ACTIVE;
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

    public CustomerState getState() {
        return state;
    }
}
