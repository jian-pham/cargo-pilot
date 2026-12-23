package dev.cargopilot.catalog.entity;

import dev.cargopilot.common.persistence.BaseEntity;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;

/** A part of the product that a package may include. The rows follow the code, so migrations add them. */
@Entity
@Table(schema = "catalog")
public class Program extends BaseEntity {
    private String code;
    private String name;

    protected Program() {}

    public String getCode() {
        return code;
    }

    public String getName() {
        return name;
    }
}
