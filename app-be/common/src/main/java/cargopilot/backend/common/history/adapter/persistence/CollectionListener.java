package cargopilot.backend.common.history.adapter.persistence;

import cargopilot.backend.common.persistence.BaseEntity;
import java.util.List;
import org.hibernate.Hibernate;
import org.hibernate.event.spi.AbstractCollectionEvent;
import org.hibernate.event.spi.DeleteContext;
import org.hibernate.event.spi.DeleteEvent;
import org.hibernate.event.spi.DeleteEventListener;
import org.hibernate.event.spi.PreCollectionRecreateEvent;
import org.hibernate.event.spi.PreCollectionRecreateEventListener;
import org.hibernate.event.spi.PreCollectionRemoveEvent;
import org.hibernate.event.spi.PreCollectionRemoveEventListener;
import org.hibernate.event.spi.PreCollectionUpdateEvent;
import org.hibernate.event.spi.PreCollectionUpdateEventListener;
import org.hibernate.type.CollectionType;
import tools.jackson.databind.JsonNode;

/** Hears of every change in the collections of a record, such as the roles of a user. */
class CollectionListener implements DeleteEventListener, PreCollectionUpdateEventListener, PreCollectionRemoveEventListener, PreCollectionRecreateEventListener {
    private final OpenTransactions transactions;

    CollectionListener(OpenTransactions transactions) {
        this.transactions = transactions;
    }

    @Override
    public void onPreUpdateCollection(PreCollectionUpdateEvent event) {
        record(event, true, true);
    }

    @Override
    public void onPreRemoveCollection(PreCollectionRemoveEvent event) {
        record(event, true, false);
    }

    @Override
    public void onPreRecreateCollection(PreCollectionRecreateEvent event) {
        record(event, false, true);
    }

    private void record(AbstractCollectionEvent event, boolean had, boolean has) {
        var persister = event.getCollectionPersister();
        var layout = EntityLayout.of(persister.getOwnerEntityPersister());
        // The role is the name of the entity, a dot, and the property.
        String name = persister.getRole().substring(persister.getOwnerEntityPersister().getEntityName().length() + 1);
        // The other side of a relation belongs to the records on that side.
        if (!layout.recorded() || !layout.keeps(name) || persister.isInverse()) {
            return;
        }
        var collection = event.getCollection();
        // Hibernate names no owner when the key is not the id, as for the rights of a role, which are kept by its code.
        Object holder = event.getAffectedOwnerOrNull() != null || collection == null ? event.getAffectedOwnerOrNull() : collection.getOwner();
        if (collection == null || !collection.wasInitialized() || !(holder instanceof BaseEntity owner)) {
            throw new IllegalStateException("the old values of " + layout.entity() + "." + name + " are unknown: change the collection itself, and do not replace it unread");
        }
        var session = event.getSession();
        var element = ((CollectionType) persister.getOwnerEntityPersister().getPropertyType(name)).getElementType(session.getFactory());
        var unproxied = Hibernate.unproxy(owner);
        String code = layout.codeOf(persister.getOwnerEntityPersister().getValues(unproxied));
        transactions.changesOf(session).collection(layout, owner.getId(), code, name,
                had ? HistoryValues.before(collection, element, session) : List.<JsonNode>of(),
                has ? HistoryValues.now(collection, element, session) : List.<JsonNode>of());
    }

    /** Hibernate deletes a collection without reading it, and then nobody could say what was in it. */
    @Override
    public void onDelete(DeleteEvent event) {
        if (!(Hibernate.unproxy(event.getObject()) instanceof BaseEntity record) || !event.getSession().contains(record)) {
            return;
        }
        var persister = event.getSession().getEntityPersister(null, record);
        var layout = EntityLayout.of(persister);
        var types = persister.getPropertyTypes();
        for (int i = 0; layout.recorded() && i < types.length; i++) {
            if (types[i].isCollectionType() && layout.kept()[i]) {
                Hibernate.initialize(persister.getValue(record, i));
            }
        }
    }

    @Override
    public void onDelete(DeleteEvent event, DeleteContext cascaded) {
        onDelete(event);
    }
}
