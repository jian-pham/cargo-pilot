package dev.cargopilot.common.history.adapter.persistence;

import dev.cargopilot.common.persistence.BaseEntity;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import org.hibernate.Hibernate;
import org.hibernate.engine.spi.SharedSessionContractImplementor;
import org.hibernate.engine.spi.TransactionCompletionCallbacks.AfterCompletionCallback;
import org.hibernate.engine.spi.TransactionCompletionCallbacks.BeforeCompletionCallback;
import org.hibernate.event.spi.AbstractCollectionEvent;
import org.hibernate.event.spi.DeleteContext;
import org.hibernate.event.spi.DeleteEvent;
import org.hibernate.event.spi.DeleteEventListener;
import org.hibernate.event.spi.PostDeleteEvent;
import org.hibernate.event.spi.PostDeleteEventListener;
import org.hibernate.event.spi.PostInsertEvent;
import org.hibernate.event.spi.PostInsertEventListener;
import org.hibernate.event.spi.PostUpdateEvent;
import org.hibernate.event.spi.PostUpdateEventListener;
import org.hibernate.event.spi.PreCollectionRecreateEvent;
import org.hibernate.event.spi.PreCollectionRecreateEventListener;
import org.hibernate.event.spi.PreCollectionRemoveEvent;
import org.hibernate.event.spi.PreCollectionRemoveEventListener;
import org.hibernate.event.spi.PreCollectionUpdateEvent;
import org.hibernate.event.spi.PreCollectionUpdateEventListener;
import org.hibernate.persister.entity.EntityPersister;
import org.hibernate.type.CollectionType;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

/**
 * Hears of every change that Hibernate writes to a company's database, and has it recorded in the same transaction. A
 * failure here fails the save: a change that nobody can see later must not be kept.
 */
public class ChangeListener implements PostInsertEventListener, PostUpdateEventListener, PostDeleteEventListener, DeleteEventListener,
        PreCollectionUpdateEventListener, PreCollectionRemoveEventListener, PreCollectionRecreateEventListener {
    private final JsonMapper json;
    /** By session, which has one transaction at a time. Removed when the transaction ends, however it ends. */
    private final Map<SharedSessionContractImplementor, PendingChanges> pending = new ConcurrentHashMap<>();

    public ChangeListener(JsonMapper json) {
        this.json = json;
    }

    private PendingChanges changesOf(SharedSessionContractImplementor session) {
        return pending.computeIfAbsent(session, key -> {
            var changes = new PendingChanges();
            // After the last flush and before the commit.
            session.getTransactionCompletionCallbacks().registerCallback((BeforeCompletionCallback) ending -> ending.doWork(connection -> changes.write(connection, json)));
            session.getTransactionCompletionCallbacks().registerCallback((AfterCompletionCallback) (committed, ended) -> pending.remove(session));
            return changes;
        });
    }

    @Override
    public void onPostInsert(PostInsertEvent event) {
        var layout = EntityLayout.of(event.getPersister());
        if (layout.recorded()) {
            changesOf(event.getSession()).created(layout, event.getId(), layout.codeOf(event.getState()));
        }
    }

    @Override
    public void onPostUpdate(PostUpdateEvent event) {
        var layout = EntityLayout.of(event.getPersister());
        if (!layout.recorded()) {
            return;
        }
        var before = event.getOldState();
        var after = event.getState();
        var types = event.getPersister().getPropertyTypes();
        if (before == null || event.getDirtyProperties() == null) {
            throw new IllegalStateException("the old values of " + layout.entity() + " are unknown: read it before changing it");
        }
        for (int i : event.getDirtyProperties()) {
            if (layout.kept()[i] && !types[i].isCollectionType()) {
                changesOf(event.getSession()).field(layout, event.getId(), layout.codeOf(after), layout.names()[i],
                        HistoryValues.of(before[i], types[i], event.getSession()), HistoryValues.of(after[i], types[i], event.getSession()));
            }
        }
    }

    @Override
    public void onPostDelete(PostDeleteEvent event) {
        var layout = EntityLayout.of(event.getPersister());
        if (!layout.recorded()) {
            return;
        }
        var state = event.getDeletedState();
        var types = event.getPersister().getPropertyTypes();
        var changes = changesOf(event.getSession());
        for (int i = 0; i < state.length; i++) {
            if (layout.kept()[i] && !types[i].isCollectionType() && state[i] != null) {
                changes.field(layout, event.getId(), layout.codeOf(state), layout.names()[i],
                        HistoryValues.of(state[i], types[i], event.getSession()), HistoryValues.of(null, types[i], event.getSession()));
            }
        }
        changes.deleted(layout, event.getId(), layout.codeOf(state));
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
        changesOf(session).collection(layout, owner.getId(), code, name,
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

    @Override
    public boolean requiresPostCommitHandling(EntityPersister persister) {
        return false;
    }
}
