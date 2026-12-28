package dev.cargopilot.common.history.config;

import dev.cargopilot.common.history.adapter.persistence.ChangeListener;
import jakarta.persistence.EntityManagerFactory;
import org.hibernate.engine.spi.SessionFactoryImplementor;
import org.hibernate.event.spi.EventType;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Configuration;
import tools.jackson.databind.json.JsonMapper;

/**
 * Listens to the companies' databases only: the factory that is injected without a name is theirs. The catalog has its own,
 * and its own log.
 */
@Configuration(proxyBeanMethods = false)
@EnableConfigurationProperties(HistoryProperties.class)
class HistoryConfig {
    HistoryConfig(EntityManagerFactory companies, JsonMapper json) {
        var events = companies.unwrap(SessionFactoryImplementor.class).getEventListenerRegistry();
        var listener = new ChangeListener(json);
        events.appendListeners(EventType.POST_INSERT, listener);
        events.appendListeners(EventType.POST_UPDATE, listener);
        events.appendListeners(EventType.POST_DELETE, listener);
        events.prependListeners(EventType.DELETE, listener);
        events.appendListeners(EventType.PRE_COLLECTION_UPDATE, listener);
        events.appendListeners(EventType.PRE_COLLECTION_REMOVE, listener);
        events.appendListeners(EventType.PRE_COLLECTION_RECREATE, listener);
    }
}
