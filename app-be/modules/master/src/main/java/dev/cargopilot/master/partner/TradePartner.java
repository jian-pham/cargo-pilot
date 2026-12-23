package dev.cargopilot.master.partner;

import dev.cargopilot.common.persistence.StampedEntity;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;

@Entity
@Table(schema = "master")
class TradePartner extends StampedEntity {
    String code;
    String name;
    String taxId;
    String address;
    String email;
    boolean active = true;
}
