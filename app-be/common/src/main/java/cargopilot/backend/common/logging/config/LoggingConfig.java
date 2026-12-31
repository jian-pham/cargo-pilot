package cargopilot.backend.common.logging.config;

import cargopilot.backend.common.logging.adapter.persistence.SqlLog;
import java.time.Duration;
import javax.sql.DataSource;
import net.ttddyy.dsproxy.support.ProxyDataSourceBuilder;
import org.springframework.beans.factory.config.BeanPostProcessor;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.env.Environment;

@Configuration
@EnableConfigurationProperties(LoggingProperties.class)
class LoggingConfig {
    /** Around whichever data source there is, so no module has to remember it. Reads the environment: it runs before properties are bound. */
    @Bean
    static BeanPostProcessor sqlLogging(Environment environment) {
        long slow = environment.getRequiredProperty("cargopilot.logging.slow-sql", Duration.class).toMillis();
        return new BeanPostProcessor() {
            @Override
            public Object postProcessAfterInitialization(Object bean, String name) {
                return bean instanceof DataSource source ? ProxyDataSourceBuilder.create(name, source).listener(new SqlLog(slow)).build() : bean;
            }
        };
    }
}
