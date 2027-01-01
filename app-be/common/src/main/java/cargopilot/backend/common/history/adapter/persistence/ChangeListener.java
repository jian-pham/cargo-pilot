package cargopilot.backend.common.history.adapter.persistence;

import cargopilot.backend.common.persistence.RecordLine;
import org.hibernate.engine.spi.SharedSessionContractImplementor;
import org.hibernate.event.spi.PostDeleteEvent;
import org.hibernate.event.spi.PostDeleteEventListener;
import org.hibernate.event.spi.PostInsertEvent;
import org.hibernate.event.spi.PostInsertEventListener;
import org.hibernate.event.spi.PostUpdateEvent;
import org.hibernate.event.spi.PostUpdateEventListener;
import org.hibernate.persister.entity.EntityPersister;

/** Hears of every row that Hibernate writes for a record. What is in its collections comes to {@link CollectionListener}. */
class ChangeListener implements PostInsertEventListener, PostUpdateEventListener, PostDeleteEventListener {
    private final OpenTransactions transactions;

    ChangeListener(OpenTransactions transactions) {
        this.transactions = transactions;
    }

    @Override
    public void onPostInsert(PostInsertEvent event) {
        var layout = EntityLayout.of(event.getPersister());
        if (layout.recorded()) {
            transactions.changesOf(event.getSession()).created(layout, event.getId(), layout.codeOf(event.getState()));
            nameOwner(layout, event.getId(), event.getEntity(), event.getSession());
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
                transactions.changesOf(event.getSession()).field(layout, event.getId(), layout.codeOf(after), layout.names()[i],
                        HistoryValues.of(before[i], types[i], event.getSession()), HistoryValues.of(after[i], types[i], event.getSession()));
            }
        }
        nameOwner(layout, event.getId(), event.getEntity(), event.getSession());
    }

    @Override
    public void onPostDelete(PostDeleteEvent event) {
        var layout = EntityLayout.of(event.getPersister());
        if (!layout.recorded()) {
            return;
        }
        var state = event.getDeletedState();
        var types = event.getPersister().getPropertyTypes();
        var changes = transactions.changesOf(event.getSession());
        for (int i = 0; i < state.length; i++) {
            if (layout.kept()[i] && !types[i].isCollectionType() && state[i] != null) {
                changes.field(layout, event.getId(), layout.codeOf(state), layout.names()[i],
                        HistoryValues.of(state[i], types[i], event.getSession()), HistoryValues.of(null, types[i], event.getSession()));
            }
        }
        changes.deleted(layout, event.getId(), layout.codeOf(state));
        nameOwner(layout, event.getId(), event.getEntity(), event.getSession());
    }

    /** The history of a record shows what happened to its lines, also after they are gone (ADR 0043). */
    private void nameOwner(EntityLayout layout, Object id, Object entity, SharedSessionContractImplementor session) {
        if (entity instanceof RecordLine line) {
            transactions.changesOf(session).belongsTo(layout, id, OwnerRef.of(line, session));
        }
    }

    @Override
    public boolean requiresPostCommitHandling(EntityPersister persister) {
        return false;
    }
}
