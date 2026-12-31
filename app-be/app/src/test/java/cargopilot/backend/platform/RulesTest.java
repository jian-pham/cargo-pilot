package cargopilot.backend.platform;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.concurrent.Callable;
import java.util.concurrent.Executors;
import javax.sql.DataSource;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.jdbc.core.simple.JdbcClient;
import tools.jackson.databind.JsonNode;

/** Logic that the system administrator adds to the save of a partner. AC numbers: app-document/01-business/logic-without-release.md. */
class RulesTest extends CompanyTest {
    private static final String RULES = "/api/system/programs/MDM_CMP_PTN/rules";
    private static final String ACTIVE = "{\"field\":\"active\",\"comparison\":\"IS\",\"values\":[\"true\"]}";
    private static final String NO_TAX_ID = "{\"field\":\"taxId\",\"comparison\":\"EMPTY\"}";
    private static final String NO_EMAIL = "{\"field\":\"email\",\"comparison\":\"EMPTY\"}";
    private static final String NAME_CHANGED = "{\"field\":\"name\",\"comparison\":\"CHANGED\"}";
    private static final String TAX_ID_NEEDED = "An active partner needs a tax id";

    @Autowired
    @Qualifier("catalog")
    DataSource catalog;

    private String system;
    private String acme;
    private String globex;

    @BeforeEach
    void signIn() throws Exception {
        system = systemToken("sysadmin");
        acme = token("acme", "admin");
        globex = tokenFor("globex", "admin");
    }

    /** The other tests share the catalog. */
    @AfterEach
    void withoutRules() throws Exception {
        set();
    }

    private static String rule(Integer id, String state, String companies, String action, String field, String more, String... conditions) {
        return "{\"id\":%s,\"name\":\"%s %s\",\"state\":\"%s\",\"companies\":%s,\"action\":\"%s\",\"field\":\"%s\",%s,\"conditions\":[%s]}"
                .formatted(id, action, field, state, companies, action, field, more, String.join(",", conditions));
    }

    private static String says(String message) {
        return "\"message\":\"" + message + "\"";
    }

    private static String refuse(Integer id, String state, String companies) {
        return rule(id, state, companies, "REFUSE", "taxId", says(TAX_ID_NEEDED), ACTIVE, NO_TAX_ID);
    }

    private static String fill(String field, String value, String... conditions) {
        return rule(null, "ON", null, "FILL", field, "\"value\":\"" + value + "\"", conditions);
    }

    private String body(String... rules) throws Exception {
        return "{\"number\":%d,\"rules\":[%s]}".formatted(done("GET", RULES, system, null).path("number").asInt(), String.join(",", rules));
    }

    private JsonNode set(String... rules) throws Exception {
        return done("PUT", RULES, system, body(rules));
    }

    /** The id of the only rule, or of the rule at this place. */
    private static int id(JsonNode answer, int place) {
        return answer.path("rules").get(place).path("rule").path("id").asInt();
    }

    private static String partner(String code, String name, String taxId, String email, int version) {
        return "{\"code\":\"%s\",\"name\":\"%s\",\"taxId\":%s,\"email\":%s,\"active\":true,\"version\":%d}".formatted(code, name, quoted(taxId), quoted(email), version);
    }

    private static String quoted(String text) {
        return text == null ? "null" : "\"" + text + "\"";
    }

    private Reply make(String token, String code, String taxId, String email) throws Exception {
        return call("POST", "/api/partners", token, partner(code, "x", taxId, email, 0));
    }

    private int stored(String token, String code) throws Exception {
        return done("GET", "/api/partners?q=" + code, token, null).size();
    }

    private static String said(Reply reply) {
        var said = new ArrayList<String>();
        reply.body().path("fields").forEach(field -> said.add(field.path("name").asString() + ": " + field.path("message").asString()));
        return reply.status() + " " + reply.body().path("code").asString() + " " + said;
    }

    @Test
    void ac1ARuleThatRefusesSavesNothingAndStandsAtItsField() throws Exception {
        var set = set(refuse(null, "ON", null));
        var reply = make(acme, "RULE-ONE", null, null);
        assertThat(said(reply)).isEqualTo("400 validation [taxId: " + TAX_ID_NEEDED + "]");
        assertThat(reply.body().path("fields").get(0).path("code").asString()).isEqualTo("rule:" + id(set, 0));
        assertThat(stored(acme, "RULE-ONE")).isZero();
        var made = make(acme, "RULE-ONE", "T1", null);
        assertThat(made.status()).isEqualTo(201);
        // The same for a change, and the refusal of the source is not hidden by it.
        String path = "/api/partners/" + made.body().path("data").path("id").asLong();
        assertThat(said(call("PUT", path, acme, partner("RULE-ONE", "Other", null, null, 0)))).startsWith("400 validation [taxId:");
        assertThat(done("GET", path, acme, null).path("name").asString()).isEqualTo("x");
    }

    @Test
    void ac1SeveralRefusalsAreShownAtOnceInTheLanguageOfTheUser() throws Exception {
        set(refuse(null, "ON", null), rule(null, "ON", null, "REFUSE", "email", says("Mail needed") + ",\"messages\":{\"vi\":\"Can thu\"}", NO_EMAIL));
        assertThat(said(make(acme, "RULE-2", null, null))).isEqualTo("400 validation [taxId: " + TAX_ID_NEEDED + ", email: Mail needed]");
        var reply = callAt(port, "POST", "/api/partners", acme, partner("RULE-2", "x", null, null, 0), Map.of("Accept-Language", "vi"));
        assertThat(said(reply)).contains("email: Can thu").contains("taxId: " + TAX_ID_NEEDED);
    }

    @Test
    void ac2AWarningIsPassedOverOnlyWhenItIsNamed() throws Exception {
        var set = set(rule(null, "ON", null, "WARN", "email", says("No mail"), NO_EMAIL), rule(null, "ON", null, "WARN", "taxId", says("No tax id"), NO_TAX_ID));
        String body = partner("RULE-3", "x", null, null, 0);
        assertThat(said(make(acme, "RULE-3", null, null))).isEqualTo("409 warningsToAccept [email: No mail, taxId: No tax id]");
        assertThat(said(callAt(port, "POST", "/api/partners", acme, body, Map.of("Accepted-Warnings", id(set, 0) + ", 999")))).isEqualTo("409 warningsToAccept [taxId: No tax id]");
        assertThat(stored(acme, "RULE-3")).isZero();
        assertThat(callAt(port, "POST", "/api/partners", acme, body, Map.of("Accepted-Warnings", id(set, 0) + "," + id(set, 1))).status()).isEqualTo(201);
    }

    @Test
    void ac2ARefusalComesBeforeAnyWarningAndCannotBePassedOver() throws Exception {
        var set = set(refuse(null, "ON", null), rule(null, "ON", null, "WARN", "email", says("No mail"), NO_EMAIL));
        var reply = callAt(port, "POST", "/api/partners", acme, partner("RULE-4", "x", null, null, 0), Map.of("Accepted-Warnings", String.valueOf(id(set, 0))));
        assertThat(said(reply)).isEqualTo("400 validation [taxId: " + TAX_ID_NEEDED + "]");
    }

    @Test
    void ac2AnEmptyFieldIsFilledInByTheFirstRuleAndAFilledOneStays() throws Exception {
        set(fill("email", "first@example.test"), fill("email", "second@example.test"));
        assertThat(make(acme, "RULE-5", null, null).body().path("data").path("email").asString()).isEqualTo("first@example.test");
        assertThat(make(acme, "RULE-6", null, "own@example.test").body().path("data").path("email").asString()).isEqualTo("own@example.test");
    }

    @Test
    void ac3ADraftIsTriedWithoutCountingForAnySave() throws Exception {
        String draft = refuse(null, "DRAFT", null);
        String attempt = "{\"rule\":%s,\"before\":%s,\"now\":%s}";
        int number = set(draft).path("number").asInt();
        assertThat(make(acme, "RULE-7", null, null).status()).isEqualTo(201);
        assertThat(done("POST", RULES + "/try", system, attempt.formatted(draft, "null", "{\"active\":\"true\",\"taxId\":null}")).toString())
                .isEqualTo("{\"met\":true,\"value\":null,\"message\":\"" + TAX_ID_NEEDED + "\"}");
        assertThat(done("POST", RULES + "/try", system, attempt.formatted(draft, "null", "{\"active\":\"false\"}")).path("met").asBoolean()).isFalse();
        String filling = fill("taxId", "NONE", NAME_CHANGED);
        assertThat(done("POST", RULES + "/try", system, attempt.formatted(filling, "{\"name\":\"a\"}", "{\"name\":\"b\"}")).path("value").asString()).isEqualTo("NONE");
        assertThat(done("POST", RULES + "/try", system, attempt.formatted(filling, "null", "{\"name\":\"b\"}")).path("met").asBoolean()).isFalse();
        assertThat(said(call("POST", RULES + "/try", system, attempt.formatted(fill("email", "none"), "null", "{}")))).startsWith("400 validation [rule.value:");
        assertThat(done("GET", RULES, system, null).path("number").asInt()).isEqualTo(number);
        refused(401, "unauthenticated", "POST", RULES + "/try", acme, attempt.formatted(draft, "null", "{}"));
    }

    @Test
    void ac4AnOlderVersionIsBroughtBackAndBothChangesAreInTheLog() throws Exception {
        int id = id(set(refuse(null, "ON", null)), 0);
        set(refuse(id, "OFF", null));
        assertThat(make(acme, "RULE-8", null, null).status()).isEqualTo(201);
        // A change of another rule is none of this one.
        set(refuse(id, "OFF", null), fill("address", "Toronto"));
        var versions = done("GET", RULES + "/" + id + "/versions", system, null);
        assertThat(versions).hasSize(2);
        assertThat(versions.get(0).path("rule").path("state").asString() + versions.get(1).path("rule").path("state").asString()).isEqualTo("OFFON");
        assertThat(versions.get(1).path("by").asString()).isEqualTo("sysadmin");

        done("PUT", RULES, system, body(versions.get(1).path("rule").toString()));
        assertThat(make(acme, "RULE-9", null, null).status()).isEqualTo(400);
        var log = JdbcClient.create(catalog).sql("select after_value::text from catalog.audit_log where action = 'CHANGE_RULES' order by id desc limit 3").query(String.class).list();
        assertThat(log.get(0)).contains("state=ON", "MDM_CMP_PTN").doesNotContain("=null");
        assertThat(log.get(2)).contains("state=OFF");
        set();
        assertThat(done("GET", RULES + "/" + id + "/versions", system, null).get(0).path("rule").isNull()).isTrue();
        // An id is never used again.
        assertThat(id(set(refuse(null, "OFF", null)), 0)).isGreaterThan(id);
    }

    @Test
    void ac5ARuleAboutAFieldThatIsGoneIsMarkedAndDoesNothing() throws Exception {
        int number = set(refuse(null, "ON", null)).path("number").asInt();
        String gone = rule(9000, "ON", null, "REFUSE", "fax", says("Fax needed"), "{\"field\":\"fax\",\"comparison\":\"EMPTY\",\"values\":[]}");
        JdbcClient.create(catalog).sql("insert into catalog.program_rules (program_id, number, rules, created_by, created_at, updated_by, updated_at)"
                + " select id, ?, ?::jsonb, 'old', now(), 'old', now() from catalog.program where code = 'MDM_CMP_PTN'")
                .params(number + 1, "{\"lastId\":9000,\"rules\":[" + gone + "]}").update();
        assertThat(done("GET", RULES, system, null).path("rules").get(0).path("missing").asBoolean()).isTrue();
        // It may stay beside others, and be turned off. It cannot be changed or made anew.
        assertThat(set(gone, fill("address", "Toronto")).path("rules").get(1).path("missing").asBoolean()).isFalse();
        assertThat(make(acme, "RULE-10", null, null).status()).isEqualTo(201);
        set(gone.replace("ON", "OFF"));
        assertThat(said(call("PUT", RULES, system, body(gone.replace("EMPTY", "NOT_EMPTY"))))).contains("rules[0].conditions[0]:", "rules[0].field:");
    }

    @Test
    void ac6ARuleOfOneCompanyDoesNotCountForAnother() throws Exception {
        set(refuse(null, "ON", "[\"acme\"]"));
        assertThat(make(acme, "RULE-11", null, null).status()).isEqualTo(400);
        assertThat(make(globex, "RULE-11", null, null).status()).isEqualTo(201);
    }

    @Test
    void ac7WhatIsFilledInCountsAsFilled() throws Exception {
        set(refuse(null, "ON", null), fill("taxId", "NONE", ACTIVE));
        assertThat(make(acme, "RULE-12", null, null).body().path("data").path("taxId").asString()).isEqualTo("NONE");
    }

    @Test
    void wasChangedIsNeverTrueOfANewRecord() throws Exception {
        set(rule(null, "ON", null, "REFUSE", "name", says("The name stays"), NAME_CHANGED));
        var made = make(acme, "RULE-13", null, null).body().path("data");
        String path = "/api/partners/" + made.path("id").asLong();
        assertThat(call("PUT", path, acme, partner("RULE-13", "x", "T", null, 0)).status()).isEqualTo(200);
        assertThat(said(call("PUT", path, acme, partner("RULE-13", "y", "T", null, 1)))).isEqualTo("400 validation [name: The name stays]");
    }

    @Test
    void whatIsWrongIsSaidAtItsField() throws Exception {
        for (var wrong : Map.of(
                rule(null, "ON", null, "REFUSE", "taxId", says("x")), "conditions",
                rule(null, "ON", null, "REFUSE", "taxId", says(" "), ACTIVE), "message",
                rule(null, "ON", null, "WARN", "fax", says("x"), ACTIVE), "field",
                rule(null, "ON", "[]", "WARN", "taxId", says("x"), ACTIVE), "companies",
                rule(null, "ON", "[\"nobody\"]", "WARN", "taxId", says("x"), ACTIVE), "companies",
                rule(null, "ON", null, "WARN", "taxId", says("x"), ACTIVE.replace("true", "maybe")), "conditions[0]",
                fill("code", "X"), "field",
                fill("email", "no mail"), "value",
                fill("taxId", " "), "value",
                refuse(99999, "ON", null), "id").entrySet()) {
            var reply = call("PUT", RULES, system, body(fill("address", "x"), wrong.getKey()));
            assertThat(reply.status() + " " + reply.body().path("fields").findValuesAsString("name")).as(wrong.getKey()).isEqualTo("400 [rules[1]." + wrong.getValue() + "]");
        }
        refused(404, "notFound", "GET", "/api/system/programs/ADM_NOT_ONE/rules", system, null);
        refused(401, "unauthenticated", "GET", RULES, acme, null);
    }

    @Test
    void ofTwoWhoSaveAtOnceOneIsTold() throws Exception {
        String body = body(refuse(null, "DRAFT", null));
        Callable<Integer> save = () -> call("PUT", RULES, system, body).status();
        try (var both = Executors.newFixedThreadPool(2)) {
            var answers = new ArrayList<Integer>();
            for (var answer : both.invokeAll(List.of(save, save))) {
                answers.add(answer.get());
            }
            assertThat(answers).containsExactlyInAnyOrder(200, 409);
        }
        // Nothing new makes no version.
        var now = done("GET", RULES, system, null);
        assertThat(set(now.path("rules").get(0).path("rule").toString()).path("number").asInt()).isEqualTo(now.path("number").asInt());
    }

    @Test
    void aProgramSaysWhichFieldsItsRecordOffers() throws Exception {
        var fields = done("GET", RULES, system, null).path("fields");
        assertThat(fields.findValuesAsString("name")).containsExactly("code", "name", "partnerGroup", "taxId", "address", "email", "active");
        // Companies have different choices, so no rule for all of them fills one in.
        assertThat(fields.get(2).path("fill").asBoolean()).isFalse();
        assertThat(fields.get(6).toString()).isEqualTo("{\"name\":\"active\",\"values\":[\"true\",\"false\"],\"fill\":false}");
        assertThat(done("GET", "/api/system/programs/ADM_ORG_USR/rules", system, null).path("fields")).isEmpty();
    }
}
