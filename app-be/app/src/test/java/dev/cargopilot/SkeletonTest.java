package dev.cargopilot;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import dev.cargopilot.common.tenancy.TenantContext;
import dev.cargopilot.master.api.PartnerLookup;
import dev.cargopilot.master.api.PartnerRef;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.file.Path;
import java.sql.DriverManager;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.concurrent.CompletableFuture;
import java.util.stream.IntStream;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.testcontainers.postgresql.PostgreSQLContainer;
import org.testcontainers.utility.MountableFile;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

/** The rules every later screen relies on, over real HTTP and a real PostgreSQL. The broker is absent on purpose. */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@ActiveProfiles("dev")
class SkeletonTest {
    static final PostgreSQLContainer DB = new PostgreSQLContainer("postgres:17-alpine")
            .withUsername("cargopilot").withPassword("cargopilot")
            .withCopyFileToContainer(MountableFile.forHostPath("../docker/init-databases.sql"), "/docker-entrypoint-initdb.d/init.sql");

    @TempDir
    static Path keys;

    @DynamicPropertySource
    static void properties(DynamicPropertyRegistry registry) {
        DB.start();
        registry.add("DB_HOST", () -> DB.getHost() + ":" + DB.getMappedPort(5432));
        registry.add("BROKER_HOST", () -> "broker.invalid");
        registry.add("cargopilot.jwt.key-directory", keys::toString);
    }

    record Reply(int status, JsonNode body) {}

    @LocalServerPort
    int port;

    @Autowired
    JsonMapper json;

    @Autowired
    PartnerLookup partnerLookup;

    @Autowired
    JdbcClient jdbc;

    final HttpClient http = HttpClient.newHttpClient();

    Reply call(String method, String path, String token, String body) throws Exception {
        var request = HttpRequest.newBuilder(URI.create("http://localhost:" + port + path)).header("Content-Type", "application/json")
                .method(method, body == null ? HttpRequest.BodyPublishers.noBody() : HttpRequest.BodyPublishers.ofString(body));
        if (token != null) {
            request.header("Authorization", "Bearer " + token);
        }
        var response = http.send(request.build(), HttpResponse.BodyHandlers.ofString());
        return new Reply(response.statusCode(), json.readTree(response.body().isEmpty() ? "null" : response.body()));
    }

    JsonNode login(String tenant, String user) throws Exception {
        var reply = call("POST", "/api/auth/login", null, "{\"tenant\":\"%s\",\"loginId\":\"%s\",\"password\":\"cargopilot\"}".formatted(tenant, user));
        assertThat(reply.status()).isEqualTo(200);
        return reply.body().path("data");
    }

    String token(String tenant, String user) throws Exception {
        return login(tenant, user).path("accessToken").asString();
    }

    @Test
    void refusesAnonymousAndWrongPasswords() throws Exception {
        assertThat(call("GET", "/api/partners", null, null).status()).isEqualTo(401);
        for (String tenant : new String[] {"acme", "nobody"}) {
            var reply = call("POST", "/api/auth/login", null, "{\"tenant\":\"" + tenant + "\",\"loginId\":\"viewer\",\"password\":\"wrong\"}");
            assertThat(reply.status()).isEqualTo(401);
            assertThat(reply.body().path("code").asString()).isEqualTo("badCredentials");
        }
    }

    @Test
    void contextNamesTheScreensInTheCallersLanguage() throws Exception {
        var request = HttpRequest.newBuilder(URI.create("http://localhost:" + port + "/api/context"))
                .header("Authorization", "Bearer " + token("acme", "viewer")).header("Accept-Language", "vi").build();
        var data = json.readTree(http.send(request, HttpResponse.BodyHandlers.ofString()).body()).path("data");
        assertThat(data.path("programs").get(0).path("name").asString()).isEqualTo("Đối tác");
        assertThat(data.path("permissions").toString()).isEqualTo("[\"partner:read\"]");
    }

    @Test
    void oneCompanyNeverSeesAnothersData() throws Exception {
        String acme = token("acme", "admin");
        assertThat(call("POST", "/api/partners", acme, "{\"code\":\"ONLYACME\",\"name\":\"x\",\"active\":true,\"version\":0}").status()).isEqualTo(201);
        assertThat(call("GET", "/api/partners?q=ONLYACME", acme, null).body().path("meta").path("total").asInt()).isEqualTo(1);
        assertThat(call("GET", "/api/partners?q=ONLYACME", token("globex", "admin"), null).body().path("meta").path("total").asInt()).isZero();
    }

    @Test
    void anotherModuleLooksUpPartnersOfTheCurrentCompanyOnly() throws Exception {
        String acme = token("acme", "admin");
        long inactive = call("POST", "/api/partners", acme, "{\"code\":\"LOOKUP\",\"name\":\"Closed\",\"active\":false,\"version\":0}")
                .body().path("data").path("id").asLong();
        // Both companies have the seeded partner, under the same id.
        long seeded = call("GET", "/api/partners?q=SEALINE", acme, null).body().path("data").get(0).path("id").asLong();

        assertThat(TenantContext.call("acme", () -> partnerLookup.findAll(List.of(inactive, seeded, -1L)))).containsOnly(
                Map.entry(inactive, new PartnerRef(inactive, "LOOKUP", "Closed", false)),
                Map.entry(seeded, new PartnerRef(seeded, "SEALINE", "Sealine Carrier (cargopilot_acme)", true)));
        assertThat(TenantContext.call("globex", () -> partnerLookup.findAll(List.of(inactive, seeded)))).containsOnly(
                Map.entry(seeded, new PartnerRef(seeded, "SEALINE", "Sealine Carrier (cargopilot_globex)", true)));
        assertThat(TenantContext.call("globex", () -> partnerLookup.find(inactive))).isEmpty();
        assertThat(TenantContext.call("acme", () -> partnerLookup.find(inactive))).map(PartnerRef::active).contains(false);
        assertThat(TenantContext.call("acme", () -> partnerLookup.findAll(List.of()))).isEmpty();
        assertThatThrownBy(() -> partnerLookup.find(seeded)).hasStackTraceContaining("Cannot determine target DataSource");
    }

    @Test
    void refusesMissingPermissionBadFieldsDuplicatesAndStaleVersions() throws Exception {
        String ok = "{\"code\":\"RULES\",\"name\":\"x\",\"active\":true,\"version\":0}";
        assertThat(call("POST", "/api/partners", token("acme", "viewer"), ok).status()).isEqualTo(403);
        String admin = token("acme", "admin");
        var invalid = call("POST", "/api/partners", admin, "{\"code\":\"\",\"name\":\"x\",\"active\":true,\"version\":0}");
        assertThat(invalid.status()).isEqualTo(400);
        assertThat(invalid.body().path("fields").get(0).path("name").asString()).isEqualTo("code");
        long id = call("POST", "/api/partners", admin, ok).body().path("data").path("id").asLong();
        assertThat(call("POST", "/api/partners", admin, ok).body().path("code").asString()).isEqualTo("conflict");
        String change = ok.replace("\"x\"", "\"y\"");
        assertThat(call("PUT", "/api/partners/" + id, admin, change).status()).isEqualTo(200);
        assertThat(call("PUT", "/api/partners/" + id, token("acme", "viewer"), change).status()).isEqualTo(403);
        assertThat(call("PUT", "/api/partners/" + id, admin, change).body().path("code").asString()).isEqualTo("staleVersion");
    }

    @Test
    void aSpentRefreshTokenRevokesItsFamily() throws Exception {
        String first = login("acme", "ops").path("refreshToken").asString();
        String body = "{\"tenant\":\"acme\",\"refreshToken\":\"%s\"}";
        var second = call("POST", "/api/auth/refresh", null, body.formatted(first));
        assertThat(second.status()).isEqualTo(200);
        assertThat(call("POST", "/api/auth/refresh", null, body.formatted(first)).status()).isEqualTo(401);
        String stolen = second.body().path("data").path("refreshToken").asString();
        assertThat(call("POST", "/api/auth/refresh", null, body.formatted(stolen)).status()).isEqualTo(401);
    }

    @Test
    void everyBusinessTableRecordsWhoAndWhen() {
        // role_permission is a list inside role, outbox_event is transport; neither is an object of its own.
        var missing = TenantContext.call("acme", () -> jdbc.sql("""
                select t.table_schema || '.' || t.table_name || '.' || c.name
                from information_schema.tables t cross join (values ('id'), ('version'), ('created_by'), ('created_at'), ('updated_by'), ('updated_at')) c(name)
                where t.table_schema in ('platform', 'master') and t.table_name not in ('role_permission', 'flyway_schema_history')
                  and not exists (select 1 from information_schema.columns k where k.table_schema = t.table_schema
                    and k.table_name = t.table_name and k.column_name = c.name and k.is_nullable = 'NO')""").query(String.class).list());
        assertThat(missing).isEmpty();
    }

    @Test
    void aRecordRemembersWhoMadeItAndWhoChangedIt() throws Exception {
        String body = "{\"code\":\"AUDIT\",\"name\":\"x\",\"active\":true,\"version\":0}";
        long id = call("POST", "/api/partners", token("acme", "admin"), body).body().path("data").path("id").asLong();
        assertThat(call("PUT", "/api/partners/" + id, token("acme", "ops"), body.replace("\"x\"", "\"y\"")).status()).isEqualTo(200);
        var who = TenantContext.call("acme", () -> jdbc.sql("select created_by || '/' || updated_by || '/' || (updated_at > created_at) from master.trade_partner where id = ?")
                .param(id).query(String.class).single());
        assertThat(who).isEqualTo("admin/ops/true");
    }

    @Test
    void impossibleValuesAreTheCallersFault() throws Exception {
        String admin = token("acme", "admin");
        for (String path : new String[] {"/api/partners/abc", "/api/partners/99999999999999999999", "/api/partners?q=%00"}) {
            assertThat(call("GET", path, admin, null).status()).as(path).isEqualTo(400);
        }
    }

    @Test
    void theAnswerNamesTheTraceItWasGiven() throws Exception {
        String trace = "4bf92f3577b34da6a3ce929d0e0e4736";
        var request = HttpRequest.newBuilder(URI.create("http://localhost:" + port + "/api/partners"))
                .header("traceparent", "00-" + trace + "-00f067aa0ba902b7-01").build();
        var response = http.send(request, HttpResponse.BodyHandlers.ofString());
        assertThat(response.statusCode()).isEqualTo(401);
        assertThat(response.headers().firstValue("X-Trace-Id")).contains(trace);
    }

    static final String SIGN_IN = "{\"tenant\":\"globex\",\"loginId\":\"%s\",\"password\":\"%s\"}";

    int signIn(String user, String password) throws Exception {
        return call("POST", "/api/auth/login", null, SIGN_IN.formatted(user, password)).status();
    }

    /** From globex, whose users no other test signs in with except admin. */
    String signInState(String user) {
        return TenantContext.call("globex", () -> jdbc.sql("""
                select failed_logins || case when locked_until is null then '' when locked_until between now() + interval '14 minutes'
                  and now() + interval '15 minutes' then ' locked' else ' other' end || ' ' || updated_by
                from platform.app_user where login_id = ?""").param(user).query(String.class).single());
    }

    /** Sends the calls while another transaction holds the row, so that all of them meet at the same moment. */
    List<Integer> atOnce(String lockRow, int calls, String path, String body) throws Exception {
        try (var db = DriverManager.getConnection("jdbc:postgresql://" + DB.getHost() + ":" + DB.getMappedPort(5432) + "/cargopilot_globex", "cargopilot", "cargopilot");
                var statement = db.createStatement()) {
            db.setAutoCommit(false);
            statement.executeQuery(lockRow + " for update").close();
            var answers = IntStream.range(0, calls).mapToObj(i -> CompletableFuture.supplyAsync(() -> {
                try {
                    return call("POST", path, null, body).status();
                } catch (Exception e) {
                    throw new IllegalStateException(e);
                }
            }, task -> Thread.ofVirtual().start(task))).toList();
            var deadline = Instant.now().plusSeconds(20);
            long waiting = 0;
            while (waiting < calls && Instant.now().isBefore(deadline)) {
                Thread.sleep(50);
                waiting = TenantContext.call("globex", () -> jdbc.sql("select count(*) from pg_stat_activity where datname = current_database() and wait_event_type = 'Lock'")
                        .query(Long.class).single());
            }
            db.commit();
            assertThat(waiting).isEqualTo(calls);
            return answers.stream().map(CompletableFuture::join).sorted().toList();
        }
    }

    @Test
    void fiveFailuresLockTheLoginForFifteenMinutes() throws Exception {
        for (int i = 0; i < 4; i++) {
            assertThat(signIn("ops", "wrong")).isEqualTo(401);
        }
        // The call was refused, its count was kept.
        assertThat(signInState("ops")).isEqualTo("4 system");
        assertThat(signIn("ops", "cargopilot")).isEqualTo(200);
        assertThat(signInState("ops")).isEqualTo("0 system");

        for (int i = 0; i < 5; i++) {
            assertThat(signIn("ops", "wrong")).isEqualTo(401);
        }
        assertThat(signInState("ops")).isEqualTo("0 locked system");
        assertThat(signIn("ops", "cargopilot")).isEqualTo(401);
        TenantContext.call("globex", () -> jdbc.sql("update platform.app_user set locked_until = now() - interval '1 second' where login_id = 'ops'").update());
        assertThat(signIn("ops", "cargopilot")).isEqualTo(200);
    }

    @Test
    void failuresAtTheSameMomentAllCount() throws Exception {
        assertThat(atOnce("select 1 from platform.app_user where login_id = 'acc'", 4, "/api/auth/login", SIGN_IN.formatted("acc", "wrong")))
                .containsExactly(401, 401, 401, 401);
        assertThat(signInState("acc")).isEqualTo("4 system");
        // The first of these locks the login. The other two passed the lock check before that and must not lift it.
        assertThat(atOnce("select 1 from platform.app_user where login_id = 'acc'", 3, "/api/auth/login", SIGN_IN.formatted("acc", "wrong")))
                .containsExactly(401, 401, 401);
        assertThat(signInState("acc")).isEqualTo("2 locked system");
    }

    @Test
    void aRefreshTokenUsedTwiceAtTheSameMomentServesOneCaller() throws Exception {
        String token = login("globex", "viewer").path("refreshToken").asString();
        String row = "select 1 from platform.refresh_token t join platform.app_user u on u.id = t.user_id where u.login_id = 'viewer'";
        assertThat(atOnce(row, 2, "/api/auth/refresh", "{\"tenant\":\"globex\",\"refreshToken\":\"" + token + "\"}")).containsExactly(200, 401);
        assertThat(TenantContext.call("globex", () -> jdbc.sql("select bool_and(revoked) from platform.refresh_token t join platform.app_user u on u.id = t.user_id where u.login_id = 'viewer'")
                .query(Boolean.class).single())).isTrue();
    }

    @Test
    void textIsStoredWithoutSurroundingBlanks() throws Exception {
        String admin = token("acme", "admin");
        String body = "{\"code\":\"TRIM\",\"name\":\"  Blue  Sea \",\"taxId\":\"   \",\"address\":\"\",\"email\":null,\"active\":true,\"version\":0}";
        var made = call("POST", "/api/partners", admin, body).body().path("data");
        assertThat(made.path("name").asString()).isEqualTo("Blue  Sea");
        assertThat(made.path("taxId").isNull() && made.path("address").isNull()).isTrue();
        call("PUT", "/api/partners/" + made.path("id").asLong(), admin, body.replace("Blue  Sea", "Red").replace("\"   \"", "\" 42 \""));
        var stored = TenantContext.call("acme", () -> jdbc.sql("select '[' || name || '][' || tax_id || ']' || (address is null) from master.trade_partner where code = 'TRIM'")
                .query(String.class).single());
        assertThat(stored).isEqualTo("[Red][42]true");
        // Blanks count in a password.
        assertThat(signIn("admin", " cargopilot ")).isEqualTo(401);
    }

    @Test
    void theListSearchTakesWildcardsLiterally() throws Exception {
        String admin = token("acme", "admin");
        String body = "{\"code\":\"WILD\",\"name\":\"50%_a\\\\b\",\"active\":true,\"version\":0}";
        assertThat(call("POST", "/api/partners", admin, body).status()).isEqualTo(201);
        for (String q : new String[] {"0%25_", "%5C", "wild"}) {
            var found = call("GET", "/api/partners?q=" + q, admin, null).body();
            assertThat(found.path("meta").path("total").asInt()).as(q).isEqualTo(1);
            assertThat(found.path("data").get(0).path("code").asString()).isEqualTo("WILD");
        }
        var beyond = call("GET", "/api/partners?q=wild&page=2147483647&size=200", admin, null);
        assertThat(beyond.status()).isEqualTo(200);
        assertThat(beyond.body().path("meta").path("total").asInt()).isEqualTo(1);
    }
}
