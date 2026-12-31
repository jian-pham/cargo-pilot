package cargopilot.backend;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.ComponentScan.Filter;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.FilterType;
import org.springframework.data.jpa.repository.config.EnableJpaRepositories;
import org.springframework.orm.jpa.persistenceunit.ManagedClassNameFilter;

/**
 * The persistence unit of the companies' databases: every module but the catalog, which has its own. Spring Boot
 * would do this by itself if there were one unit only; a new module needs no change here.
 */
@Configuration(proxyBeanMethods = false)
@EnableJpaRepositories(excludeFilters = @Filter(type = FilterType.REGEX, pattern = TenantPersistence.CATALOG + ".*"))
class TenantPersistence {
    static final String CATALOG = "cargopilot\\.backend\\.catalog\\.";

    @Bean
    ManagedClassNameFilter companyEntities() {
        return className -> !className.matches(CATALOG + ".*");
    }
}
