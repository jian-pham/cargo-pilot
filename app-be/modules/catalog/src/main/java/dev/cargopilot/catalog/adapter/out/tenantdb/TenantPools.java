package dev.cargopilot.catalog.adapter.out.tenantdb;

import com.zaxxer.hikari.HikariDataSource;
import dev.cargopilot.catalog.application.port.in.PasswordCipherService;
import dev.cargopilot.catalog.application.service.copy.CatalogCopy;
import dev.cargopilot.common.tenancy.TenantContext;
import dev.cargopilot.common.tenancy.TenantUnavailableException;
import dev.cargopilot.common.tenancy.adapter.persistence.SchemaMigrations;
import dev.cargopilot.common.tenancy.port.TenantRegistry;
import dev.cargopilot.platform.api.ProductMenuService;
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
public class TenantPools implements TenantRegistry {
    private static final Logger log = LoggerFactory.getLogger(TenantPools.class);

    private final Map<String, TenantPool> pools = new ConcurrentHashMap<>();
    /** The database that this thread prepares and that nobody else may reach yet. */
    private final ThreadLocal<Preparing> preparing = new ThreadLocal<>();
    // One thread for each database: one that hangs must not hold up the others, nor the scheduler.
    private final ExecutorService background = Executors.newVirtualThreadPerTaskExecutor();
    private final PoolProperties properties;
    private final PasswordCipherService cipher;
    private final SchemaMigrations migrations;
    private final CatalogCopy copy;
    private final ObjectProvider<ProductMenuService> products;

    private record Preparing(String tenant, TenantPool pool) {}

    /** @param products looked up late: it reads through JPA, whose setup asks for the companies first */
    TenantPools(PoolProperties properties, PasswordCipherService cipher, SchemaMigrations migrations, CatalogCopy copy,
            ObjectProvider<ProductMenuService> products) {
        this.properties = properties;
        this.cipher = cipher;
        this.migrations = migrations;
        this.copy = copy;
        this.products = products;
    }

    @Override
    public boolean isActive(String tenant) {
        return tenant != null && pools.containsKey(tenant);
    }

    @Override
    public String nameOf(String tenant) {
        return copy.nameOf(tenant);
    }

    @Override
    public ZoneId zoneOf(String tenant) {
        return copy.zoneOf(tenant);
    }

    @Override
    public String currencyOf(String tenant) {
        return copy.currencyOf(tenant);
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
        var mine = preparing.get();
        var pool = mine != null && mine.tenant().equals(tenant) ? mine.pool() : pools.get(tenant);
        if (pool == null) {
            throw new TenantUnavailableException(tenant, null);
        }
        return pool.connect();
    }

    /** At the start: every active company at the same time, and never longer than the configured wait. */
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

    /**
     * Opens and migrates a database without serving it yet. Fails with the reason, and then leaves nothing open.
     *
     * @param setup runs last, for this company and in this database; for everybody else nothing has changed yet
     */
    public TenantPool open(TenantConnection connection, Runnable setup) {
        var pool = poolFor(connection);
        try {
            pool.prepare();
            workIn(connection.tenant(), pool, setup);
            return pool;
        } catch (RuntimeException e) {
            pool.close();
            throw e;
        }
    }

    /** Runs in this database, for this company, before anybody else can reach it. */
    private void workIn(String tenant, TenantPool pool, Runnable work) {
        preparing.set(new Preparing(tenant, pool));
        try {
            TenantContext.call(tenant, () -> {
                work.run();
                return null;
            });
        } finally {
            preparing.remove();
        }
    }

    public void replace(String tenant, TenantPool pool) {
        var previous = pools.put(tenant, pool);
        if (previous != null) {
            previous.close();
        }
    }

    public void remove(String tenant) {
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
        pools.keySet().forEach(this::remove);
    }

    private TenantPool poolFor(TenantConnection connection) {
        return new TenantPool(connection.tenant(), () -> dataSource(connection), database -> migrations.migrateTenant(connection.tenant(), database),
                pool -> workIn(connection.tenant(), pool, () -> copy.compare(products.getObject().read())));
    }

    private HikariDataSource dataSource(TenantConnection connection) {
        long timeout = properties.connectTimeout().toMillis();
        long seconds = Math.max(1, properties.connectTimeout().toSeconds() - 1);
        var pool = new HikariDataSource();
        pool.setPoolName("tenant-" + connection.tenant());
        pool.setJdbcUrl(connection.url());
        pool.setUsername(connection.username());
        pool.setPassword(cipher.decrypt(connection.password()));
        pool.setMaximumPoolSize(connection.poolSize());
        pool.setMinimumIdle(0);
        pool.setIdleTimeout(properties.idleTimeout().toMillis());
        pool.setConnectionTimeout(timeout);
        // Shorter than the pool's own limit, so that the failure says why. loginTimeout covers a server that accepts and stays silent.
        pool.addDataSourceProperty("connectTimeout", String.valueOf(seconds));
        pool.addDataSourceProperty("loginTimeout", String.valueOf(seconds));
        pool.addDataSourceProperty("tcpKeepAlive", "true");
        return pool;
    }
}
