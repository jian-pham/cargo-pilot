package cargopilot.backend.common.repeat.adapter.persistence;

import cargopilot.backend.common.repeat.CallKey;
import cargopilot.backend.common.repeat.port.AnsweredCalls;
import java.time.Duration;
import java.util.function.Supplier;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

/**
 * The table {@code idempotency_key} of one module, with the transactions of its records: both are saved together. A module with a database
 * of its own declares one as a bean. Every other gets one for the database of the company.
 */
public final class CallStore implements AnsweredCalls.OfModule {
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

    @Override
    public <T> T inTransaction(Supplier<T> work) {
        return tx.execute(status -> work.get());
    }

    @Override
    public boolean begin(CallKey key, byte[] request) {
        return jdbc.sql("insert into " + module + ".idempotency_key (id, login_id, call, request) values (?, ?, ?, ?) on conflict (id) do nothing")
                .params(key.id(), key.loginId(), key.call(), key.fingerprint(request)).update() == 1;
    }

    @Override
    public void finish(CallKey key, int status, byte[] answer) {
        jdbc.sql("update " + module + ".idempotency_key set status = ?, answer = ? where id = ?").params(status, key.seal(answer), key.id()).update();
    }

    @Override
    public AnsweredCalls.Stored find(CallKey key) {
        return jdbc.sql("select request, status, answer from " + module + ".idempotency_key where id = ?").param(key.id())
                .query((row, n) -> new AnsweredCalls.Stored(row.getBytes("request"), row.getInt("status"), row.getBytes("answer"))).single();
    }

    int forget(Duration olderThan) {
        return jdbc.sql("delete from " + module + ".idempotency_key where created_at < now() - ? * interval '1 second'").param(olderThan.toSeconds()).update();
    }
}
