package cargopilot.backend.common.repeat;

import static org.assertj.core.api.Assertions.assertThat;

import cargopilot.backend.RunningApplication;
import cargopilot.backend.common.repeat.adapter.persistence.CallStores;
import cargopilot.backend.common.tenancy.TenantContext;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.Callable;
import java.util.concurrent.Executors;
import javax.sql.DataSource;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.jdbc.core.simple.JdbcClient;

/** Saving twice makes one record (ADR 0023). */
class OnceTest extends RunningApplication {
    private static final String PARTNERS = "/api/partners";
    private static final String CUSTOMERS = "/api/system/customers";
    private static final String CUSTOMER = "{\"code\":\"%s\",\"name\":\"%s\"}";

    @Autowired
    JdbcClient jdbc;

    @Autowired
    @Qualifier("catalog")
    DataSource catalog;

    @Autowired
    CallStores stores;

    private Reply send(String path, String token, String key, String body) throws Exception {
        return callAt(port, "POST", path, token, body, Map.of("Idempotency-Key", key));
    }

    private static String partner(String code, String name) {
        return "{\"code\":\"%s\",\"name\":\"%s\",\"active\":true,\"version\":0}".formatted(code, name);
    }

    private static String newKey() {
        return UUID.randomUUID().toString();
    }

    private long partnersNamed(String name) {
        return TenantContext.call("globex", () -> jdbc.sql("select count(*) from master.trade_partner where name = ?").param(name).query(Long.class).single());
    }

    @Test
    void theSameCallAgainGetsTheFirstAnswerAndMakesNothing() throws Exception {
        String admin = token("globex", "admin");
        String key = newKey();
        var first = send(PARTNERS, admin, key, partner("ONCE-1", "Once one"));
        assertThat(first.status()).isEqualTo(201);
        assertThat(send(PARTNERS, admin, key, partner("ONCE-1", "Once one"))).isEqualTo(first);
        assertThat(partnersNamed("Once one")).isEqualTo(1);
    }

    @Test
    void theSameKeyWithOtherContentIsRefused() throws Exception {
        String admin = token("globex", "admin");
        String key = newKey();
        assertThat(send(PARTNERS, admin, key, partner("ONCE-2", "Once two")).status()).isEqualTo(201);
        var other = send(PARTNERS, admin, key, partner("ONCE-2B", "Once two changed"));
        assertThat(other.status()).isEqualTo(409);
        assertThat(other.body().path("code").asString()).isEqualTo("savedBefore");
        assertThat(partnersNamed("Once two changed")).isZero();
    }

    @Test
    void aSecondCallWaitsForTheFirstOne() throws Exception {
        String admin = token("globex", "admin");
        String key = newKey();
        Callable<Reply> call = () -> send(PARTNERS, admin, key, partner("ONCE-3", "Once three"));
        try (var threads = Executors.newFixedThreadPool(6)) {
            var answers = threads.invokeAll(List.of(call, call, call, call, call, call));
            for (var answer : answers) {
                assertThat(answer.get().status()).isEqualTo(201);
                assertThat(answer.get()).isEqualTo(answers.getFirst().get());
            }
        }
        assertThat(partnersNamed("Once three")).isEqualTo(1);
    }

    @Test
    void aRefusedCallKeepsNothingSoTheUserCorrectsItWithTheSameKey() throws Exception {
        String admin = token("globex", "admin");
        String key = newKey();
        assertThat(send(PARTNERS, admin, newKey(), partner("ONCE-4", "Once four")).status()).isEqualTo(201);
        var refused = send(PARTNERS, admin, key, partner("ONCE-4", "Once four again"));
        assertThat(refused.status()).isEqualTo(409);
        assertThat(refused.body().path("code").asString()).isEqualTo("conflict");
        assertThat(send(PARTNERS, admin, key, partner("ONCE-4B", "Once four again")).status()).isEqualTo(201);
    }

    @Test
    void aCallWithoutAKeyOrWithOneThatCanBeGuessedIsRefused() throws Exception {
        String admin = token("globex", "admin");
        for (String key : List.of("", "1", "not-a-key-but-as-long-as-a-uuid-is-x")) {
            var refused = send(PARTNERS, admin, key, partner("ONCE-5", "Once five"));
            assertThat(refused.status()).isEqualTo(400);
            assertThat(refused.body().path("code").asString()).isEqualTo("idempotencyKeyMissing");
        }
        assertThat(partnersNamed("Once five")).isZero();
    }

    @Test
    void theKeyOfAnotherUserIsAnotherKey() throws Exception {
        String key = newKey();
        assertThat(send(PARTNERS, token("globex", "admin"), key, partner("ONCE-6", "Once six")).status()).isEqualTo(201);
        String other = userWith("globex", "once-other", "UTC", "partner:read", "partner:write");
        assertThat(send(PARTNERS, other, key, partner("ONCE-6", "Once six")).body().path("code").asString()).isEqualTo("conflict");
    }

    @Test
    void theLinkOfANewUserComesAgainButCannotBeReadInTheDatabase() throws Exception {
        String admin = token("acme", "admin");
        String office = call("GET", "/api/offices", admin, null).body().path("data").get(0).path("code").asString();
        String key = newKey();
        String body = "{\"loginId\":\"once-user\",\"displayName\":\"Once\",\"email\":\"once@example.com\",\"office\":\"%s\",\"roles\":[\"VIEWER\"],\"language\":\"en\"}".formatted(office);
        var made = send("/api/users", admin, key, body);
        assertThat(made.status()).isEqualTo(201);
        String link = made.body().path("data").path("link").asString();
        assertThat(link).contains("#acme.");
        assertThat(send("/api/users", admin, key, body)).isEqualTo(made);
        var stored = TenantContext.call("acme", () -> jdbc.sql("select id || request || answer from platform.idempotency_key where call = 'POST /api/users'")
                .query(byte[].class).list());
        assertThat(stored).isNotEmpty().allSatisfy(row -> assertThat(new String(row, StandardCharsets.ISO_8859_1)).doesNotContain(link, "once-user", key));
    }

    @Test
    void theSystemHasItInTheDatabaseOfTheCatalog() throws Exception {
        String system = systemToken("once-system");
        String key = newKey();
        var first = send(CUSTOMERS, system, key, CUSTOMER.formatted("ONCE-SYS", "Once"));
        assertThat(first.status()).isEqualTo(201);
        assertThat(send(CUSTOMERS, system, key, CUSTOMER.formatted("ONCE-SYS", "Once"))).isEqualTo(first);
        assertThat(send(CUSTOMERS, system, key, CUSTOMER.formatted("ONCE-SYS", "Changed")).body().path("code").asString()).isEqualTo("savedBefore");

        String table = "{\"added\":[" + CUSTOMER.formatted("ONCE-ROW", "Row") + "],\"changed\":[]}";
        String next = newKey();
        var saved = send(CUSTOMERS + "/changes", system, next, table);
        assertThat(saved.status()).isEqualTo(200);
        assertThat(send(CUSTOMERS + "/changes", system, next, table)).isEqualTo(saved);
    }

    /** The registration opens its own transactions elsewhere, so it is easily left out of the one that keeps the key. */
    @Test
    void aCompanyIsRegisteredInTheTransactionOfItsKey() throws Exception {
        String system = systemToken("once-system");
        assertThat(send(CUSTOMERS, system, newKey(), CUSTOMER.formatted("ONCE-CO", "Once")).status()).isEqualTo(201);
        String key = newKey();
        String body = """
                {"code":"once-co","name":"Once","customerCode":"ONCE-CO","country":"MX","currency":"MXN","timeZone":"America/Mexico_City","language":"en",
                 "packageCode":"BASIC","startsOn":"2026-01-01","endsOn":null,
                 "connection":{"host":"nowhere.invalid","port":5432,"databaseName":"once_co","username":"once_co","password":"once-secret","poolSize":3}}""";
        var made = send("/api/system/tenants", system, key, body);
        assertThat(made.status()).isEqualTo(201);
        assertThat(send("/api/system/tenants", system, key, body)).isEqualTo(made);
        long sameTransaction = JdbcClient.create(catalog).sql("""
                select count(*) from catalog.tenant t, catalog.idempotency_key k
                where t.code = 'once-co' and k.call = 'POST /api/system/tenants' and k.login_id = 'once-system' and k.xmin = t.xmin""").query(Long.class).single();
        assertThat(sameTransaction).isEqualTo(1);
    }

    @Test
    void anOldKeyIsForgotten() throws Exception {
        String admin = token("globex", "admin");
        String system = systemToken("once-system");
        String old = newKey();
        String young = newKey();
        assertThat(send(PARTNERS, admin, old, partner("ONCE-7", "Once seven")).status()).isEqualTo(201);
        assertThat(send(CUSTOMERS, system, old, CUSTOMER.formatted("ONCE-OLD", "Old")).status()).isEqualTo(201);
        String age = "update %s.idempotency_key set created_at = now() - interval '25 hours'";
        TenantContext.call("globex", () -> jdbc.sql(age.formatted("master")).update());
        JdbcClient.create(catalog).sql(age.formatted("catalog")).update();
        assertThat(send(PARTNERS, admin, young, partner("ONCE-8", "Once eight")).status()).isEqualTo(201);

        stores.forgetOld();

        assertThat(send(PARTNERS, admin, old, partner("ONCE-7", "Once seven")).body().path("code").asString()).isEqualTo("conflict");
        assertThat(send(CUSTOMERS, system, old, CUSTOMER.formatted("ONCE-OLD", "Old")).body().path("code").asString()).isEqualTo("conflict");
        assertThat(send(PARTNERS, admin, young, partner("ONCE-8", "Once eight")).status()).isEqualTo(201);
    }
}
