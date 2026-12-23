package dev.cargopilot;

import static org.assertj.core.api.Assertions.assertThat;

import dev.cargopilot.common.tenancy.TenantContext;
import java.net.URI;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.simple.JdbcClient;

/** The rules every later screen relies on. */
class SkeletonTest extends RunningApplication {
    @Autowired
    JdbcClient jdbc;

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
}
