package cargopilot.backend.master;

import static org.assertj.core.api.Assertions.assertThat;

import cargopilot.backend.platform.CompanyTest;
import java.util.Map;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import tools.jackson.databind.JsonNode;

/** Logic that the system administrator adds to the save of a location. AC numbers: app-document/01-business/logic-without-release.md. The rest of it: platform/RulesTest. */
class LocationRulesTest extends CompanyTest {
    private static final String RULES = "/api/system/programs/MDM_LOC_LCN/rules";
    private static final String PATH = "/api/locations";
    private static final String BODY = "{\"code\":\"%s\",\"name\":\"%s\",\"kinds\":[%s],\"timeZone\":\"%s\",\"active\":true,\"version\":0}";
    private static final String SAIGON = "Asia/Ho_Chi_Minh";

    private String system;
    private String acme;

    @BeforeEach
    void signIn() throws Exception {
        system = systemToken("sysadmin");
        acme = token("acme", "admin");
    }

    /** The other tests share the catalog. */
    @AfterEach
    void withoutRules() throws Exception {
        set();
    }

    /** Only for places that these tests make: classes that run at the same time have locations of their own. */
    private static String rule(String action, String field, String more, String condition) {
        return "{\"id\":null,\"name\":\"x\",\"state\":\"ON\",\"companies\":null,\"action\":\"%s\",\"field\":\"%s\",%s,\"conditions\":[%s]}".formatted(action, field, more, condition);
    }

    private static String is(String field, String value) {
        return "{\"field\":\"%s\",\"comparison\":\"IS\",\"values\":[\"%s\"]}".formatted(field, value);
    }

    private String body(String... rules) throws Exception {
        return "{\"number\":%d,\"rules\":[%s]}".formatted(done("GET", RULES, system, null).path("number").asInt(), String.join(",", rules));
    }

    private JsonNode set(String... rules) throws Exception {
        return done("PUT", RULES, system, body(rules));
    }

    private Reply make(String code, String kinds, String zone) throws Exception {
        return call("POST", PATH, acme, BODY.formatted(code, "Rule port", kinds, zone));
    }

    private static String said(Reply reply) {
        var one = reply.body().path("fields").get(0);
        return "%d %s %d %s: %s".formatted(reply.status(), reply.body().path("code").asString(), reply.body().path("fields").size(), one.path("name").asString(), one.path("message").asString());
    }

    @Test
    void ac1ARuleRefusesALocationAndStandsBesideWhatTheSourceRefuses() throws Exception {
        set(rule("REFUSE", "kinds", "\"message\":\"Not a seaport only\"", is("name", "Rule port") + "," + is("kinds", "SEAPORT")));
        assertThat(said(make("VNZRA", "\"SEAPORT\"", SAIGON))).isEqualTo("400 validation 1 kinds: Not a seaport only");
        assertThat(make("VNZRA", "\"SEAPORT\"", "Nowhere/City").body().path("fields").findValuesAsString("name")).containsExactly("timeZone", "kinds");
        var made = make("VNZRA", "\"AIRPORT\",\"SEAPORT\"", SAIGON);
        assertThat(made.status()).isEqualTo(201);
        String path = PATH + "/" + made.body().path("data").path("id").asLong();
        assertThat(said(call("PUT", path, acme, BODY.formatted("VNZRA", "Rule port", "\"SEAPORT\"", SAIGON)))).isEqualTo("400 validation 1 kinds: Not a seaport only");
        // All kinds are one text, in their order.
        set(rule("REFUSE", "kinds", "\"message\":\"Not both\"", is("name", "Rule port") + "," + is("kinds", "SEAPORT AIRPORT")));
        assertThat(said(make("VNZRC", "\"AIRPORT\",\"SEAPORT\"", SAIGON))).isEqualTo("400 validation 1 kinds: Not both");
    }

    @Test
    void ac2AWarningAboutALocationIsPassedOverWhenItIsNamed() throws Exception {
        var set = set(rule("WARN", "timeZone", "\"message\":\"The clock moves\"", is("name", "Moved port") + ",{\"field\":\"timeZone\",\"comparison\":\"CHANGED\"}"));
        String path = PATH + "/" + make("VNZRB", "\"SEAPORT\"", SAIGON).body().path("data").path("id").asLong();
        String body = BODY.formatted("VNZRB", "Moved port", "\"SEAPORT\"", "Asia/Bangkok");
        assertThat(said(call("PUT", path, acme, body))).isEqualTo("409 warningsToAccept 1 timeZone: The clock moves");
        String id = set.path("rules").get(0).path("rule").path("id").asString();
        assertThat(callAt(port, "PUT", path, acme, body, Map.of("Accepted-Warnings", id)).status()).isEqualTo(200);
    }

    @Test
    void aLocationOffersItsFieldsAndNoneToFillIn() throws Exception {
        var fields = done("GET", RULES, system, null).path("fields");
        assertThat(fields.findValuesAsString("name")).containsExactly("code", "name", "country", "kinds", "timeZone", "active");
        assertThat(fields).noneMatch(field -> field.path("fill").asBoolean());
        refused(400, "validation", "PUT", RULES, system, body(rule("FILL", "country", "\"value\":\"VN\"", is("name", "Rule port"))));
        // A rule there could lock a company out.
        for (String program : new String[] {"ADM_ORG_USR", "ADM_ORG_OFC"}) {
            assertThat(done("GET", "/api/system/programs/" + program + "/rules", system, null).path("fields")).isEmpty();
        }
    }
}
