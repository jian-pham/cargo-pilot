package cargopilot.backend.common.history.adapter.persistence;

import cargopilot.backend.common.history.RecordRef;
import cargopilot.backend.common.persistence.BaseEntity;
import cargopilot.backend.common.persistence.RecordLine;
import org.hibernate.Hibernate;
import org.hibernate.engine.spi.SharedSessionContractImplementor;
import org.hibernate.proxy.HibernateProxy;

/** Names the record that a line belongs to. */
final class OwnerRef {
    private OwnerRef() {}

    /** Without its code when nobody has read the record: to load it only for its name is not worth it. */
    static RecordRef of(RecordLine line, SharedSessionContractImplementor session) {
        var owner = line.owner();
        var proxy = HibernateProxy.extractLazyInitializer(owner);
        if (proxy != null && proxy.isUninitialized()) {
            return new RecordRef(RecordRef.moduleOf(proxy.getPersistentClass()), proxy.getPersistentClass().getSimpleName(), (Long) proxy.getInternalIdentifier(), null);
        }
        var record = Hibernate.unproxy(owner, BaseEntity.class);
        var persister = session.getEntityPersister(null, record);
        var layout = EntityLayout.of(persister);
        return new RecordRef(layout.module(), layout.entity(), record.getId(), layout.codeOf(persister.getValues(record)));
    }
}
