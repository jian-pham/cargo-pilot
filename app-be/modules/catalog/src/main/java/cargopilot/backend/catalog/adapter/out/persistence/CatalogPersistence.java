package cargopilot.backend.catalog.adapter.out.persistence;

import cargopilot.backend.catalog.domain.model.Tenant;
import cargopilot.backend.common.repeat.adapter.persistence.CallStore;
import cargopilot.backend.common.tenancy.adapter.persistence.SchemaMigrations;
import com.zaxxer.hikari.HikariDataSource;
import jakarta.persistence.EntityManagerFactory;
import javax.sql.DataSource;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.boot.jpa.EntityManagerFactoryBuilder;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.data.jpa.repository.config.EnableJpaRepositories;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.orm.jpa.JpaTransactionManager;
import org.springframework.orm.jpa.LocalContainerEntityManagerFactoryBean;

/**
 * The catalog's own database, persistence unit and transactions. None of them is a default candidate, so code that
 * asks for a data source or a transaction without naming one always gets the company's.
 */
@Configuration(proxyBeanMethods = false)
@EnableJpaRepositories(basePackageClasses = TenantRepository.class,
        entityManagerFactoryRef = "catalogEntityManagerFactory", transactionManagerRef = "catalogTransactionManager")
class CatalogPersistence {
    private static final String CATALOG = "catalog";
    private static final int POOL_SIZE = 5;

    // Closed by name: the bean others see is wrapped to log its SQL.
    @Bean(defaultCandidate = false, destroyMethod = "close")
    @Qualifier(CATALOG)
    DataSource catalogDataSource(CatalogProperties properties, SchemaMigrations migrations) {
        var pool = new HikariDataSource();
        pool.setPoolName(CATALOG);
        pool.setJdbcUrl(properties.url());
        pool.setUsername(properties.username());
        pool.setPassword(properties.password());
        pool.setMaximumPoolSize(POOL_SIZE);
        pool.setMinimumIdle(1);
        try {
            migrations.migrateCatalog(pool, CATALOG);
        } catch (RuntimeException e) {
            pool.close();
            throw new CatalogUnusableException(e);
        }
        return pool;
    }

    @Bean(defaultCandidate = false)
    @Qualifier(CATALOG)
    LocalContainerEntityManagerFactoryBean catalogEntityManagerFactory(EntityManagerFactoryBuilder builder, @Qualifier(CATALOG) DataSource database) {
        return builder.dataSource(database).packages(Tenant.class).persistenceUnit(CATALOG).build();
    }

    @Bean(defaultCandidate = false)
    @Qualifier(CATALOG)
    JpaTransactionManager catalogTransactionManager(@Qualifier(CATALOG) EntityManagerFactory entities) {
        return new JpaTransactionManager(entities);
    }

    @Bean
    CallStore catalogCalls(@Qualifier(CATALOG) DataSource database, @Qualifier(CATALOG) JpaTransactionManager transactions) {
        return new CallStore(CATALOG, JdbcClient.create(database), transactions);
    }
}
