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
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Map;
import java.util.concurrent.CompletableFuture;
import java.util.stream.IntStream;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;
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
@ExtendWith(OutputCaptureExtension.class)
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

    JsonNode refusal(String method, String path, String token, String language, String body, int status) throws Exception {
        var request = HttpRequest.newBuilder(URI.create("http://localhost:" + port + path)).header("Content-Type", "application/json")
                .header("Accept-Language", language).method(method, HttpRequest.BodyPublishers.ofString(body));
        if (token != null) {
            request.header("Authorization", "Bearer " + token);
        }
        var response = http.send(request.build(), HttpResponse.BodyHandlers.ofString());
        var error = json.readTree(response.body());
        assertThat(response.statusCode()).isEqualTo(status);
        assertThat(error.propertyNames()).containsExactly("status", "code", "message", "detail", "fields");
        return error;
    }

    @Test
    void aRefusalSpeaksTheLanguageOfTheCaller() throws Exception {
        // In the security filter, in a service, and in the check of the fields.
        assertThat(refusal("GET", "/api/partners", null, "vi-VN,en;q=0.5", "", 401).path("message").asString()).isEqualTo("Vui lòng đăng nhập lại.");
        assertThat(refusal("GET", "/api/partners", null, "fr", "", 401).path("message").asString()).isEqualTo("Please sign in again.");
        String admin = token("acme", "admin");
        assertThat(refusal("GET", "/api/partners/999999", admin, "vi", "", 404).path("message").asString()).isEqualTo("Bản ghi không tồn tại.");
        String tooLong = "{\"code\":\"ABCDEFGHIJKLMNOPQRSTUVWXYZ\",\"name\":\"x\",\"active\":true,\"version\":0}";
        assertThat(refusal("POST", "/api/partners", admin, "en", tooLong, 400).path("fields").get(0).path("message").asString()).isEqualTo("At most 20 characters.");
        assertThat(refusal("GET", "/api/partners?size=201", admin, "vi", "", 400).path("fields").get(0).path("message").asString()).isEqualTo("Không được vượt quá 200.");
        assertThat(refusal("GET", "/api/partners?page=x", admin, "en", "", 400).path("fields").get(0).path("message").asString()).isEqualTo("Not valid.");
    }

    /** Refused by the server or by the check of the address, before any code of ours. */
    @Test
    void aFailureOutsideTheControllersHasTheSameShape() throws Exception {
        assertThat(refusal("GET", "/api//partners", null, "en", "", 400).path("code").asString()).isEqualTo("badRequest");
        refusal("GET", "/error", null, "en", "", 401);
        refusal("GET", "/error", token("acme", "admin"), "en", "", 403);
    }

    @Test
    void aTimeIsStoredAsOneMomentAndShownInTheOfficeOfTheReader() throws Exception {
        String admin = token("acme", "admin");
        var made = call("POST", "/api/partners", admin, "{\"code\":\"CLOCK\",\"name\":\"x\",\"active\":true,\"version\":0}").body().path("data");
        long epoch = made.path("createdAt").path("epoch").asLong();
        // The same number in the answer and in the database, whatever the time zone of the connection.
        assertThat(TenantContext.call("acme", () -> jdbc.sql("select (extract(epoch from created_at) * 1000)::bigint from master.trade_partner where code = 'CLOCK' and created_at = to_timestamp(:epoch / 1000.0)")
                .param("epoch", epoch).query(Long.class).single())).isEqualTo(epoch);
        var toronto = call("GET", "/api/partners/" + made.path("id").asLong(), token("acme", "ops"), null).body().path("data").path("createdAt");
        assertThat(toronto.path("epoch").asLong()).isEqualTo(epoch);
        assertThat(toronto.path("zone").asString()).isEqualTo("America/Toronto");
        assertThat(made.path("createdAt").path("zone").asString()).isEqualTo("Asia/Ho_Chi_Minh");
        assertThat(made.path("createdAt").path("local").asString()).endsWith("+07:00");
        assertThat(OffsetDateTime.parse(toronto.path("local").asString()).toInstant()).isEqualTo(Instant.ofEpochMilli(epoch));
        assertThat(call("GET", "/api/context", token("acme", "ops"), null).body().path("data").path("office").path("timeZone").asString()).isEqualTo("America/Toronto");
    }

    @Test
    void theLogFollowsARequestDownToTheStatement(CapturedOutput log) throws Exception {
        String admin = token("acme", "admin");
        String body = "{\"code\":\"LOGGED\",\"name\":\"Private Name\",\"active\":true,\"version\":0}";
        assertThat(call("POST", "/api/partners", admin, body).status()).isEqualTo(201);
        assertThat(call("POST", "/api/partners", admin, body).status()).isEqualTo(409);
        // The line of the request is written after the answer has left.
        for (int i = 0; i < 40 && !log.getOut().contains(" at TradePartnerRepository.saveAndFlush"); i++) {
            Thread.sleep(50);
        }
        var lines = log.getOut().lines().filter(line -> line.contains("acme/SGN/admin")).toList();
        assertThat(lines).anyMatch(line -> line.matches(".*\\[[0-9a-f]{32},[0-9a-f]{16}].*sql \\d+ms: insert into master.trade_partner .*\\?.*"))
                .anyMatch(line -> line.matches(".*repository TradePartnerRepository.saveAndFlush \\d+ms ok"))
                .anyMatch(line -> line.matches(".*service TradePartnerServiceImpl.create \\d+ms ok"))
                .anyMatch(line -> line.matches(".*controller TradePartnerController.create \\d+ms ok"))
                .anyMatch(line -> line.matches(".*failed sql \\d+ms state 23505: insert.*"))
                .anyMatch(line -> line.matches(".*POST /api/partners 201 \\d+ms, 1 sql \\d+ms"))
                .anyMatch(line -> line.matches(".*POST /api/partners 409 .* at TradePartnerRepository.saveAndFlush"));
        assertThat(log.getOut()).doesNotContain("Private Name").doesNotContain(admin);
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

    @Test
    void theBackendsAddressLeadsToOneDocumentPerModule() throws Exception {
        try (var browser = HttpClient.newBuilder().followRedirects(HttpClient.Redirect.NORMAL).build()) {
            var page = browser.send(HttpRequest.newBuilder(URI.create("http://localhost:" + port + "/")).build(), HttpResponse.BodyHandlers.ofString());
            assertThat(page.statusCode()).isEqualTo(200);
            assertThat(page.uri().getPath()).isEqualTo("/swagger-ui/index.html");
            assertThat(page.body()).contains("swagger-ui");
        }

        var modules = call("GET", "/v3/api-docs/swagger-config", null, null).body().path("urls").findValuesAsString("name");
        assertThat(modules).containsExactlyInAnyOrder("master", "platform");
        assertThat(call("GET", "/v3/api-docs/master", null, null).body().path("paths").propertyNames())
                .containsExactlyInAnyOrder("/api/partners", "/api/partners/{id}");
        var context = call("GET", "/v3/api-docs/platform", null, null).body().path("paths").path("/api/context").path("get");
        assertThat(context.isObject()).isTrue();
        assertThat(context.path("parameters").isEmpty()).isTrue();
        assertThat(call("GET", "/api/partners", null, null).status()).isEqualTo(401);
    }
}
