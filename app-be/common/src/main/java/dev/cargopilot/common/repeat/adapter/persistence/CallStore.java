package dev.cargopilot.common.repeat.adapter.persistence;

import dev.cargopilot.common.repeat.CallKey;
import java.time.Duration;
import java.util.function.Supplier;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

/**
 * The table {@code idempotency_key} of one module, with the transactions of its records: both are saved together. A module with a database
 * of its own declares one as a bean. Every other gets one for the database of the company.
 */
public final class CallStore {
    /** @param answer null while the first call has not finished, which only that call can see */
    public record Stored(byte[] request, Integer status, byte[] answer) {}

    private final String module;
    private final JdbcClient jdbc;
    private final TransactionTemplate tx;

    /** @param module the name of its schema and of its package */
    public CallStore(String module, JdbcClient jdbc, PlatformTransactionManager transactions) {
        this.module = module;
        this.jdbc = jdbc;
        this.tx = new TransactionTemplate(transactions);
    }

    String module() {
        return module;
    }

    public <T> T inTransaction(Supplier<T> work) {
        return tx.execute(status -> work.get());
    }

    /**
     * Waits for a call that is running with the same key.
     *
     * @return false when that one was saved
     */
    public boolean begin(CallKey key, byte[] request) {
        return jdbc.sql("insert into " + module + ".idempotency_key (id, login_id, call, request) values (?, ?, ?, ?) on conflict (id) do nothing")
                .params(key.id(), key.loginId(), key.call(), key.fingerprint(request)).update() == 1;
    }

    public void finish(CallKey key, int status, byte[] answer) {
        jdbc.sql("update " + module + ".idempotency_key set status = ?, answer = ? where id = ?").params(status, key.seal(answer), key.id()).update();
    }

    public Stored find(CallKey key) {
        return jdbc.sql("select request, status, answer from " + module + ".idempotency_key where id = ?").param(key.id())
                .query((row, n) -> new Stored(row.getBytes("request"), row.getInt("status"), row.getBytes("answer"))).single();
    }

    int forget(Duration olderThan) {
        return jdbc.sql("delete from " + module + ".idempotency_key where created_at < now() - ? * interval '1 second'").param(olderThan.toSeconds()).update();
    }
}
