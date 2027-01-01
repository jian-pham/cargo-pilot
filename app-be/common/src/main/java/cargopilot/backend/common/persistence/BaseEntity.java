package cargopilot.backend.common.persistence;

import cargopilot.backend.common.history.NotInHistory;
import jakarta.persistence.Column;
import jakarta.persistence.EntityListeners;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.MappedSuperclass;
import jakarta.persistence.Version;
import java.time.Instant;
import org.springframework.data.annotation.CreatedBy;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.LastModifiedBy;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.jpa.domain.support.AuditingEntityListener;

/**
 * The base of every entity, without exception: id, optimistic lock, and who created and changed the row, and when.
 * All of it is set here, never by a caller. ModuleBoundariesTest fails when an entity does not extend this.
 */
@MappedSuperclass
@EntityListeners(AuditingEntityListener.class)
public abstract class BaseEntity {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Version
    @NotInHistory
    private int version;

    @CreatedBy
    @NotInHistory
    @Column(updatable = false)
    private String createdBy;

    @CreatedDate
    @NotInHistory
    @Column(updatable = false)
    private Instant createdAt;

    @LastModifiedBy
    @NotInHistory
    private String updatedBy;

    @LastModifiedDate
    @NotInHistory
    private Instant updatedAt;

    /** Makes this save write the record, so that its version rises although only something that belongs to it changed (ADR 0043). */
    public void touch() {
        updatedAt = Instant.now();
    }

    public Long getId() {
        return id;
    }

    public int getVersion() {
        return version;
    }

    public String getCreatedBy() {
        return createdBy;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public String getUpdatedBy() {
        return updatedBy;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }
}
