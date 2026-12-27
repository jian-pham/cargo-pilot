package dev.cargopilot.catalog;

import static org.assertj.core.api.Assertions.assertThat;

import dev.cargopilot.RunningApplication;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import tools.jackson.databind.JsonNode;

/** What a package means for the users of a tenant. AC numbers: tenants-and-subscriptions.md. */
class PackageOnEachRequestTest extends RunningApplication {
    private static final ZoneId ZONE = ZoneId.of("America/Toronto");
    private static final String PARTNER = "{\"code\":\"%s\",\"name\":\"x\",\"active\":true,\"version\":0}";

    private String system;

    @BeforeEach
    void signIn() throws Exception {
        system = systemToken("sysadmin");
    }

    private JsonNode done(String method, String path, String body) throws Exception {
        var reply = call(method, "/api/system" + path, system, body);
        assertThat(reply.status()).as(path + " " + reply.body()).isBetween(200, 201);
        return reply.body().path("data");
    }

    /** A package of its own with the program, and an active tenant that has it for this period. */
    private long open(String code, LocalDate from, LocalDate to) throws Exception {
        String upper = code.toUpperCase();
        long id = done("POST", "/packages", "{\"code\":\"%s\",\"name\":\"x\",\"maxUsers\":5,\"programs\":[\"MDM_CMP_PTN\"]}".formatted(upper)).path("id").asLong();
        done("POST", "/customers", "{\"code\":\"%s\",\"name\":\"x\"}".formatted(upper));
        var db = TestDatabases.empty(code);
        done("POST", "/tenants", """
                {"code":"%s","name":"%s inc","customerCode":"%s","country":"CA","currency":"CAD","timeZone":"%s","language":"en","packageCode":"%s",
                 "startsOn":"%s","endsOn":%s,"connection":{"host":"%s","port":%d,"databaseName":"%s","username":"%s","password":"%s","poolSize":3}}"""
                .formatted(code, code, upper, ZONE, upper, from, to == null ? "null" : "\"" + to + "\"",
                        db.host(), db.port(), db.databaseName(), db.username(), db.password()));
        assertThat(done("POST", "/tenants/" + code + "/activate", null).path("state").asString()).isEqualTo("ACTIVE");
        return id;
    }

    private void programs(long id, int version, String list) throws Exception {
        done("PUT", "/packages/" + id, "{\"name\":\"x\",\"maxUsers\":5,\"programs\":%s,\"version\":%d}".formatted(list, version));
    }

    private void refused(String code, String method, String token) throws Exception {
        var reply = call(method, "/api/partners", token, method.equals("GET") ? null : PARTNER.formatted("REFUSED"));
        assertThat(reply.status()).isEqualTo(403);
        assertThat(reply.body().path("code").asString()).isEqualTo(code);
    }

    private List<String> menu(String token) throws Exception {
        var reply = call("GET", "/api/context", token, null);
        assertThat(reply.status()).isEqualTo(200);
        return reply.body().path("data").path("programs").findValuesAsString("page");
    }

    /** AC-2 and AC-3: one token all the way. */
    @Test
    void aProgramComesAndGoesWithThePackageFromTheNextRequest() throws Exception {
        long id = open("bundled", LocalDate.of(2026, 1, 1), null);
        String token = token("bundled", "admin");
        assertThat(call("GET", "/api/partners", token, null).status()).isEqualTo(200);
        assertThat(menu(token)).contains("modules/master/partner");

        programs(id, 0, "[]");
        refused("notInPackage", "GET", token);
        refused("notInPackage", "POST", token);
        assertThat(menu(token)).doesNotContain("modules/master/partner");
        // The package speaks before the role: this user may not write anyway.
        refused("notInPackage", "POST", token("bundled", "viewer"));
        assertThat(call("GET", "/api/partners", token("acme", "admin"), null).status()).isEqualTo(200);
        // Users belong to no package.
        assertThat(call("DELETE", "/api/users/viewer/sessions", token, null).status()).isEqualTo(204);

        programs(id, 1, "[\"MDM_CMP_PTN\"]");
        assertThat(call("GET", "/api/partners", token, null).status()).isEqualTo(200);
        assertThat(menu(token)).contains("modules/master/partner");
        refused("forbidden", "POST", token("bundled", "viewer"));
    }

    /** AC-3: also by another subscription. */
    @Test
    void anotherSubscriptionWorksFromTheNextRequest() throws Exception {
        var today = LocalDate.now(ZONE);
        open("upgraded", today.minusDays(100), today.minusDays(30));
        String token = token("upgraded", "admin");
        refused("subscriptionEnded", "GET", token);
        done("POST", "/tenants/upgraded/subscriptions", "{\"packageCode\":\"BASIC\",\"startsOn\":\"%s\",\"endsOn\":null}".formatted(today.minusDays(1)));
        assertThat(call("GET", "/api/partners", token, null).status()).isEqualTo(200);
    }

    /** AC-5 */
    @Test
    void afterTheEndReadingWorksAndSavingDoesNot() throws Exception {
        var today = LocalDate.now(ZONE);
        open("lapsed", today.minusDays(100), today.minusDays(2));
        var session = login("lapsed", "admin");
        String token = session.path("accessToken").asString();
        assertThat(call("GET", "/api/partners", token, null).status()).isEqualTo(200);
        assertThat(menu(token)).contains("modules/master/partner");
        refused("subscriptionReadOnly", "POST", token);

        String refresh = "{\"tenant\":\"lapsed\",\"refreshToken\":\"%s\"}";
        var renewed = call("POST", "/api/auth/refresh", null, refresh.formatted(session.path("refreshToken").asString()));
        assertThat(renewed.status()).isEqualTo(200);
        assertThat(call("POST", "/api/auth/logout", null, refresh.formatted(renewed.body().path("data").path("refreshToken").asString())).status()).isEqualTo(204);
        assertThat(call("POST", "/api/auth/logout-everywhere", token("lapsed", "admin"), null).status()).isEqualTo(204);
    }

    /** AC-5 */
    @Test
    void after14DaysBothAreRefused() throws Exception {
        var today = LocalDate.now(ZONE);
        open("expired", today.minusDays(100), today.minusDays(16));
        String token = token("expired", "admin");
        refused("subscriptionEnded", "GET", token);
        refused("subscriptionEnded", "POST", token);
        assertThat(menu(token)).doesNotContain("modules/master/partner");
    }

    @Test
    void theContextHasTheNameOfTheTenantAsItIsToday() throws Exception {
        open("titled", LocalDate.of(2026, 1, 1), null);
        String token = token("titled", "admin");
        var context = call("GET", "/api/context", token, null).body().path("data");
        assertThat(context.path("tenant").asString()).isEqualTo("titled");
        assertThat(context.path("tenantName").asString()).isEqualTo("titled inc");
        done("PUT", "/tenants/titled", "{\"name\":\"Titled Ltd\",\"language\":\"en\",\"version\":%d}".formatted(done("GET", "/tenants/titled", null).path("version").asInt()));
        assertThat(call("GET", "/api/context", token, null).body().path("data").path("tenantName").asString()).isEqualTo("Titled Ltd");
    }
}
