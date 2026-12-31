package cargopilot.backend.common.history.config;

import cargopilot.backend.common.history.adapter.persistence.HistoryListeners;
import jakarta.persistence.EntityManagerFactory;
import org.hibernate.engine.spi.SessionFactoryImplementor;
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
        HistoryListeners.listenTo(companies.unwrap(SessionFactoryImplementor.class), json);
    }
}
