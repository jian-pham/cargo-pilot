package cargopilot.backend.catalog.adapter.out.tenantdb;

import cargopilot.backend.common.tenancy.TenantUnavailableException;
import com.zaxxer.hikari.HikariDataSource;
import java.sql.Connection;
import java.sql.SQLException;
import java.util.concurrent.locks.ReentrantLock;
import java.util.function.Consumer;
import java.util.function.Supplier;
import javax.sql.DataSource;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

/**
 * The connections of one company, and whether its database answers. While it does not, callers are refused at once
 * instead of each waiting for a timeout.
 */
class TenantPool implements AutoCloseable {
    private static final Logger log = LoggerFactory.getLogger(TenantPool.class);

    private final String tenant;
    private final Supplier<HikariDataSource> factory;
    private final Consumer<DataSource> migrations;
    private final Consumer<TenantPool> check;
    private final ReentrantLock preparing = new ReentrantLock();
    private volatile HikariDataSource pool;
    private volatile boolean available;
    private volatile boolean closed;

    /**
     * @param factory makes the pool when it is first needed: a password that cannot be decrypted fails this company only
     * @param check looks at the migrated database, and fails when it must not be served. Only its own thread can connect meanwhile
     */
    TenantPool(String tenant, Supplier<HikariDataSource> factory, Consumer<DataSource> migrations, Consumer<TenantPool> check) {
        this.tenant = tenant;
        this.factory = factory;
        this.migrations = migrations;
        this.check = check;
    }

    boolean isAvailable() {
        return available;
    }

    /** Connects, migrates and checks. Fails with the reason when the database cannot be used. */
    void prepare() {
        preparing.lock();
        try {
            if (pool == null) {
                pool = factory.get();
            }
            migrations.accept(pool);
            check.accept(this);
            available = !closed;
        } finally {
            preparing.unlock();
            if (closed) {
                close();
            }
        }
    }

    /** For the start and the retries: a failure is logged and leaves the company unavailable. */
    void tryPrepare() {
        if (available || closed || preparing.isLocked()) {
            return;
        }
        try {
            prepare();
            log.info("Database of {} is ready", tenant);
        } catch (RuntimeException e) {
            log.warn("Database of {} is unavailable, will retry: {}", tenant, FailureReason.of(e));
        }
    }

    Connection connect() {
        if (!available && !preparing.isHeldByCurrentThread()) {
            throw new TenantUnavailableException(tenant, null);
        }
        try {
            return pool.getConnection();
        } catch (SQLException e) {
            // Without a cause the pool was merely busy; with one, the database refused or did not answer.
            if (e.getCause() != null && available) {
                available = false;
                log.warn("Database of {} stopped answering, will retry: {}", tenant, FailureReason.of(e));
            }
            throw new TenantUnavailableException(tenant, e);
        }
    }

    /** Ends connections in use as well: a suspended company, or one that moved, must not go on writing here. */
    @Override
    public void close() {
        closed = true;
        available = false;
        // While it is being prepared, prepare() closes it at its end: closing a pool that is just opening would leak it.
        if (preparing.tryLock()) {
            try {
                if (pool != null) {
                    pool.close();
                }
            } finally {
                preparing.unlock();
            }
        }
    }
}
