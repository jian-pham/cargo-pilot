package cargopilot.backend.catalog.adapter.out.tenantdb;

import cargopilot.backend.catalog.application.port.in.KnownCompanies;
import cargopilot.backend.catalog.application.port.in.ReleaseCheck;
import cargopilot.backend.catalog.application.port.out.ServedDatabases;
import cargopilot.backend.catalog.domain.error.DatabaseUnusableException;
import cargopilot.backend.catalog.domain.model.TenantConnection;
import cargopilot.backend.common.tenancy.TenantUnavailableException;
import cargopilot.backend.common.tenancy.adapter.persistence.SchemaMigrations;
import cargopilot.backend.common.tenancy.port.TenantRegistry;
import cargopilot.backend.platform.api.ProductMenuService;
import jakarta.annotation.PreDestroy;
import java.sql.Connection;
import java.time.ZoneId;
import java.util.Collection;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ExecutionException;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.TimeoutException;
import java.util.stream.Collectors;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

/**
 * The active companies of the catalog, in memory, each with its connections. A company that is not in here is not
 * served, so a request costs no catalog query and goes on while the catalog itself is down.
 */
@Component
class TenantPools implements TenantRegistry, ServedDatabases {
    private static final Logger log = LoggerFactory.getLogger(TenantPools.class);

    private final Map<String, TenantPool> pools = new ConcurrentHashMap<>();
    private final PreparedDatabase prepared = new PreparedDatabase();
    // One thread for each database: one that hangs must not hold up the others, nor the scheduler.
    private final ExecutorService background = Executors.newVirtualThreadPerTaskExecutor();
    private final PoolProperties properties;
    private final TenantDataSources sources;
    private final SchemaMigrations migrations;
    private final KnownCompanies companies;
    private final ReleaseCheck release;
    private final ObjectProvider<ProductMenuService> products;

    /** @param products looked up late: it reads through JPA, whose setup asks for the companies first */
    TenantPools(PoolProperties properties, TenantDataSources sources, SchemaMigrations migrations, KnownCompanies companies, ReleaseCheck release,
            ObjectProvider<ProductMenuService> products) {
        this.properties = properties;
        this.sources = sources;
        this.migrations = migrations;
        this.companies = companies;
        this.release = release;
        this.products = products;
    }

    @Override
    public boolean isActive(String tenant) {
        return tenant != null && pools.containsKey(tenant);
    }

    @Override
    public String nameOf(String tenant) {
        return companies.nameOf(tenant);
    }

    @Override
    public ZoneId zoneOf(String tenant) {
        return companies.zoneOf(tenant);
    }

    @Override
    public String currencyOf(String tenant) {
        return companies.currencyOf(tenant);
    }

    @Override
    public Set<String> active() {
        return Set.copyOf(pools.keySet());
    }

    @Override
    public Set<String> available() {
        return pools.entrySet().stream().filter(e -> e.getValue().isAvailable()).map(Map.Entry::getKey).collect(Collectors.toUnmodifiableSet());
    }

    @Override
    public Connection connect(String tenant) {
        var pool = prepared.of(tenant).orElseGet(() -> pools.get(tenant));
        if (pool == null) {
            throw new TenantUnavailableException(tenant, null);
        }
        return pool.connect();
    }

    @Override
    public void openAll(Collection<TenantConnection> connections) {
        connections.forEach(connection -> replace(connection.tenant(), poolFor(connection)));
        var attempts = pools.values().stream().map(pool -> CompletableFuture.runAsync(pool::tryPrepare, background)).toArray(CompletableFuture[]::new);
        try {
            CompletableFuture.allOf(attempts).get(properties.startWait().toMillis(), TimeUnit.MILLISECONDS);
        } catch (TimeoutException e) {
            log.warn("Some databases are still not ready, serving the others");
        } catch (ExecutionException e) {
            throw new IllegalStateException(e.getCause());
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw new IllegalStateException("interrupted while opening databases", e);
        }
    }

    @Override
    public Opened open(TenantConnection connection, Runnable setup) {
        String tenant = connection.tenant();
        var pool = poolFor(connection);
        try {
            pool.prepare();
            prepared.workIn(tenant, pool, setup);
        } catch (RuntimeException e) {
            pool.close();
            // The words of the driver stay in the log.
            log.warn("The database of {} cannot be opened: {}", tenant, FailureReason.of(e));
            throw new DatabaseUnusableException(FailureReason.kindOf(e), e);
        }
        return new Opened() {
            @Override
            public void serve() {
                replace(tenant, pool);
            }

            @Override
            public void close() {
                pool.close();
            }
        };
    }

    private void replace(String tenant, TenantPool pool) {
        var previous = pools.put(tenant, pool);
        if (previous != null) {
            previous.close();
        }
    }

    @Override
    public void stop(String tenant) {
        var pool = pools.remove(tenant);
        if (pool != null) {
            pool.close();
        }
    }

    @Scheduled(fixedDelayString = "${cargopilot.catalog.pools.retry-delay}")
    void retryUnavailable() {
        pools.values().stream().filter(pool -> !pool.isAvailable()).forEach(pool -> background.execute(pool::tryPrepare));
    }

    @PreDestroy
    void closeAll() {
        background.shutdownNow();
        pools.keySet().forEach(this::stop);
    }

    private TenantPool poolFor(TenantConnection connection) {
        String tenant = connection.tenant();
        return new TenantPool(tenant, () -> sources.of(connection), database -> migrations.migrateTenant(tenant, database),
                pool -> prepared.workIn(tenant, pool, () -> release.compare(products.getObject().read())));
    }
}
