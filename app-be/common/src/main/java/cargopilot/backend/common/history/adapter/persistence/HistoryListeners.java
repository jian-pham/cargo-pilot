package cargopilot.backend.common.history.adapter.persistence;

import org.hibernate.engine.spi.SessionFactoryImplementor;
import org.hibernate.event.spi.EventType;
import tools.jackson.databind.json.JsonMapper;

/**
 * Hears of every change that Hibernate writes to a company's database, and has it recorded in the same transaction. A
 * failure here fails the save: a change that nobody can see later must not be kept.
 */
public final class HistoryListeners {
    private HistoryListeners() {}

    public static void listenTo(SessionFactoryImplementor companies, JsonMapper json) {
        var events = companies.getEventListenerRegistry();
        var transactions = new OpenTransactions(new ChangeWriter(json));
        var records = new ChangeListener(transactions);
        events.appendListeners(EventType.POST_INSERT, records);
        events.appendListeners(EventType.POST_UPDATE, records);
        events.appendListeners(EventType.POST_DELETE, records);
        var collections = new CollectionListener(transactions);
        events.prependListeners(EventType.DELETE, collections);
        events.appendListeners(EventType.PRE_COLLECTION_UPDATE, collections);
        events.appendListeners(EventType.PRE_COLLECTION_REMOVE, collections);
        events.appendListeners(EventType.PRE_COLLECTION_RECREATE, collections);
    }
}
