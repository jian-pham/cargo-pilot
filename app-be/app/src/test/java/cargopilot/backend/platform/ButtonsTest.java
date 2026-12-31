package cargopilot.backend.platform;

import static org.assertj.core.api.Assertions.assertThat;

import cargopilot.backend.common.tenancy.TenantContext;
import cargopilot.backend.platform.api.PageDeclarations;
import java.util.ArrayList;
import java.util.List;
import javax.sql.DataSource;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.jdbc.core.simple.JdbcClient;
import tools.jackson.databind.JsonNode;

/** What the system administrator sets for the buttons of a screen. AC numbers: app-document/01-business/buttons.md. */
class ButtonsTest extends CompanyTest {
    private static final String USERS = "/api/system/programs/ADM_ORG_USR/buttons";
    private static final String PARTNERS = "/api/system/programs/MDM_CMP_PTN/buttons";
    private static final String OFFICES = "{\"id\":\"offices\",\"function\":\"open-program\",\"target\":\"ADM_ORG_OFC\",\"name\":\"Offices\",\"names\":{\"vi\":\"Van phong\"},\"place\":\"LIST\"%s}";
    private static final String LINK = "{\"id\":\"password-link\"%s}";

    @Autowired
    JdbcClient jdbc;

    @Autowired
    PageDeclarations pages;

    @Autowired
    @Qualifier("catalog")
    DataSource catalog;

    private String system;
    private String admin;

    @BeforeEach
    void signIn() throws Exception {
        system = systemToken("sysadmin");
        admin = token("acme", "admin");
    }

    /** The other tests share the catalog. */
    @AfterEach
    void asBrought() throws Exception {
        for (String path : List.of(USERS, PARTNERS)) {
            set(path, "", "");
        }
        assertThat(JdbcClient.create(catalog).sql("select count(*) from catalog.program where buttons is not null").query(Integer.class).single()).isZero();
    }

    private String body(String path, String groups, String buttons) throws Exception {
        return "{\"version\":%d,\"groups\":[%s],\"buttons\":[%s]}".formatted(done("GET", path, system, null).path("version").asInt(), groups, buttons);
    }

    private JsonNode set(String path, String groups, String buttons) throws Exception {
        return done("PUT", path, system, body(path, groups, buttons));
    }

    private void wrong(String path, String field, String groups, String buttons) throws Exception {
        var reply = call("PUT", path, system, body(path, groups, buttons));
        assertThat(reply.status() + " " + reply.body().path("fields").findValuesAsString("name")).as(buttons).isEqualTo("400 [" + field + "]");
    }

    private JsonNode screen(String token, String code) throws Exception {
        for (JsonNode program : done("GET", "/api/context", token, null).path("programs")) {
            if (program.path("code").asString().equals(code)) {
                return program;
            }
        }
        throw new AssertionError("no " + code);
    }

    private List<String> buttons(String token, String code) throws Exception {
        return ids(screen(token, code).path("buttons"));
    }

    /** Not findValues: a button also has the id of its group. */
    private static List<String> ids(JsonNode buttons) {
        var ids = new ArrayList<String>();
        buttons.forEach(button -> ids.add(button.path("id").asString()));
        return ids;
    }

    @Test
    void ac1WhatIsSetIsSeenInEveryCompanyAtTheNextRequest() throws Exception {
        assertThat(buttons(admin, "ADM_ORG_USR")).containsExactly("password-link");
        var answer = set(USERS, "{\"id\":\"more\",\"name\":\"More\",\"names\":{\"vi\":\"Them\"},\"menu\":true}",
                OFFICES.formatted("") + "," + LINK.formatted(",\"name\":\"Send a link\",\"icon\":\"mail\",\"style\":\"MAIN\",\"group\":\"more\""));
        assertThat(answer.path("buttons").findValuesAsString("code")).containsExactly("user:offices", "user:password-link");
        for (String token : List.of(admin, tokenFor("globex", "admin"))) {
            var its = screen(token, "ADM_ORG_USR").path("buttons");
            assertThat(ids(its)).containsExactly("offices", "password-link");
            assertThat(its.get(1).path("name").asString() + its.get(1).path("icon").asString() + its.get(1).path("style").asString()).isEqualTo("Send a linkmailMAIN");
            assertThat(its.get(1).path("group").toString()).isEqualTo("{\"id\":\"more\",\"name\":\"More\",\"menu\":true}");
        }
        assertThat(JdbcClient.create(catalog).sql("select after_value::text from catalog.audit_log where action = 'CHANGE_PROGRAM' order by id desc limit 1").query(String.class).single())
                .contains("Send a link", "id=offices").doesNotContain("=null");
        // Only what differs is stored, so a later release still changes the rest.
        assertThat(JdbcClient.create(catalog).sql("select buttons -> 'buttons' -> 1 ->> 'conditions' from catalog.program where code = 'ADM_ORG_USR'").query(String.class).optional()).isEmpty();
        // Somebody else changed it in the meantime.
        refused(409, "staleVersion", "PUT", USERS, system, "{\"version\":0,\"groups\":[],\"buttons\":[]}");
    }

    @Test
    void ac2OnlyDeclaredFunctionsCanBeCalled() throws Exception {
        String one = "{\"id\":\"%s\",\"function\":\"%s\",\"name\":\"x\",\"place\":\"%s\"}";
        wrong(USERS, "buttons[0].function", "", one.formatted("mine", "drop-table", "PANEL"));
        // That of another page.
        wrong(PARTNERS, "buttons[0].function", "", one.formatted("mine", "password-link", "PANEL"));
        wrong(USERS, "buttons[0].place", "", one.formatted("mine", "password-link", "LIST"));
        wrong(USERS, "buttons[0].function", "", LINK.formatted(",\"function\":\"open-program\",\"target\":\"ADM_ORG_OFC\""));
        set(USERS, "", one.formatted("mine", "password-link", "PANEL"));
        assertThat(buttons(admin, "ADM_ORG_USR")).containsExactly("mine", "password-link");
    }

    @Test
    void ac3AButtonThatOpensAProgramIsOnlyThereForWhoeverMayOpenThat() throws Exception {
        set(PARTNERS, "", OFFICES.formatted(""));
        String both = userWith("acme", "btn-both", "UTC", "partner:read", "partner:offices", "office:read");
        String one = userWith("acme", "btn-one", "UTC", "partner:read", "partner:offices");
        assertThat(buttons(both, "MDM_CMP_PTN")).containsExactly("offices");
        assertThat(buttons(one, "MDM_CMP_PTN")).isEmpty();
        wrong(PARTNERS, "buttons[0].target", "", OFFICES.formatted("").replace("ADM_ORG_OFC", "ADM_ORG_NOT"));
    }

    @Test
    void ac4ARoleHasItsOwnButtonsAndTheCallsTheyNeed() throws Exception {
        String helper = userWith("acme", "btn-helper", "UTC", "user:read", "user:write");
        String linker = userWith("acme", "btn-linker", "UTC", "user:read", "user:password-link");
        String mine = userWith("acme", "btn-mine", "UTC", "user:read", "user:mine");
        String path = "/api/users/" + done("GET", "/api/users?q=btn-helper", admin, null).get(0).path("id").asLong() + "/password-link";
        assertThat(buttons(helper, "ADM_ORG_USR")).isEmpty();
        assertThat(buttons(linker, "ADM_ORG_USR")).containsExactly("password-link");
        refused(403, "forbidden", "POST", path, helper, null);
        refused(403, "forbidden", "POST", path, mine, null);

        set(USERS, "", "{\"id\":\"mine\",\"function\":\"password-link\",\"name\":\"Mine\",\"place\":\"PANEL\"}");
        // The right for the call follows from the button, and shows no other button that needs it.
        assertThat(buttons(mine, "ADM_ORG_USR")).containsExactly("mine");
        assertThat(screen(mine, "ADM_ORG_USR").path("controls").findValuesAsString("code")).containsExactly("user:read", "user:mine");
        // It got through to the rule that nobody makes a link for somebody with more rights.
        refused(409, "notYoursToGive", "POST", path, mine, null);
        var table = done("GET", "/api/roles/" + role(admin, "VIEWER") + "/controls", admin, null).path("controls");
        for (JsonNode control : table) {
            assertThat(control.path("shared").asBoolean()).as(control.toString()).isEqualTo(List.of("user:mine", "user:password-link").contains(control.path("code").asString()));
        }
    }

    @Test
    void ac5ARoleCanOnlyBeGivenWhatTheProgramHas() throws Exception {
        String roles = "/api/roles/" + role(admin, "ACCOUNTANT") + "/controls";
        int version = done("GET", roles, admin, null).path("role").path("version").asInt();
        String more = "{\"version\":%d,\"controls\":[\"partner:read\",\"partner:offices\"]}";
        assertThat(call("PUT", roles, admin, more.formatted(version)).status()).isEqualTo(400);
        set(PARTNERS, "", OFFICES.formatted(""));
        assertThat(given(done("PUT", roles, admin, more.formatted(version)))).contains("partner:offices");

        String starting = "/api/system/starting-roles/VIEWER/controls";
        var had = done("GET", starting, system, null);
        done("PUT", starting, system, "{\"version\":%d,\"controls\":[\"partner:read\",\"location:read\",\"partner:offices\"]}".formatted(had.path("version").asInt()));
        assertThat(given(done("GET", starting, system, null))).contains("partner:offices");
        // A program without buttons again: gone everywhere.
        set(PARTNERS, "", "");
        assertThat(given(done("GET", roles, admin, null))).doesNotContain("partner:offices");
        assertThat(given(done("GET", starting, system, null))).containsExactlyInAnyOrderElementsOf(given(had));
        assertThat(JdbcClient.create(catalog).sql("select count(*) from catalog.starting_role_control where control_code = 'partner:offices'").query(Integer.class).single()).isZero();
        allow(admin, "ACCOUNTANT", "\"partner:read\",\"location:read\"");
    }

    @Test
    void ac6ConditionsAskOnlyForWhatThePageHas() throws Exception {
        String grey = LINK.formatted(",\"otherwise\":\"GREY\",\"reason\":%s,\"conditions\":[%s]");
        String email = "{\"field\":\"email\",\"comparison\":\"NOT_EMPTY\"}";
        wrong(USERS, "buttons[0].conditions[0]", "", grey.formatted("\"x\"", "{\"field\":\"passwordHash\",\"comparison\":\"NOT_EMPTY\"}"));
        wrong(USERS, "buttons[0].conditions[0]", "", grey.formatted("\"x\"", "{\"field\":\"active\",\"comparison\":\"IS\",\"values\":[\"maybe\"]}"));
        wrong(USERS, "buttons[0].conditions[1]", "", grey.formatted("\"x\"", email + ",{\"field\":\"email\",\"comparison\":\"IS\"}"));
        wrong(USERS, "buttons[0].reason", "", grey.formatted("null", email));
        // There is no record above a list.
        wrong(USERS, "buttons[0].conditions", "", OFFICES.formatted(",\"conditions\":[" + email + "]"));
        set(USERS, "", grey.formatted("\"No address\"", email));
        var button = screen(admin, "ADM_ORG_USR").path("buttons").get(0);
        assertThat(button.path("conditions").toString()).isEqualTo("[{\"field\":\"email\",\"comparison\":\"NOT_EMPTY\",\"values\":[]}]");
        assertThat(button.path("otherwise").asString() + " " + button.path("reason").asString()).isEqualTo("GREY No address");
    }

    @Test
    void ac7OneThatIsNotShownIsGoneForEverybodyUntilItIsAsThePageHasIt() throws Exception {
        String path = "/api/users/" + done("GET", "/api/users?q=viewer", admin, null).get(0).path("id").asLong() + "/password-link";
        set(USERS, "", LINK.formatted(",\"shown\":false"));
        assertThat(buttons(admin, "ADM_ORG_USR")).isEmpty();
        refused(403, "forbidden", "POST", path, admin, null);
        assertThat(done("GET", "/api/roles/" + role(admin, "ADMIN") + "/controls", admin, null).path("controls").findValuesAsString("code")).doesNotContain("user:password-link");
        var set = done("GET", USERS, system, null).path("buttons").get(0);
        assertThat(set.path("values").path("shown").asBoolean()).isFalse();
        set(USERS, "", json.writeValueAsString(set.path("standard")));
        assertThat(buttons(admin, "ADM_ORG_USR")).containsExactly("password-link");
    }

    @Test
    void ac8AFunctionThatThisVersionLacksIsMarkedAndDrawnForNobody() throws Exception {
        JdbcClient.create(catalog).sql("""
                update catalog.program set version = version + 1, buttons = '{"groups":[],"buttons":[{"id":"old","function":"gone","name":"Old","place":"PANEL"}]}' where code = 'ADM_ORG_USR'""").update();
        String old = "{\"id\":\"old\",\"function\":\"gone\",\"name\":\"Older\",\"place\":\"PANEL\"}";
        // It may stay, also when something else is saved.
        assertThat(set(USERS, "", old).path("buttons").get(0).path("missing").asBoolean()).isTrue();
        assertThat(buttons(admin, "ADM_ORG_USR")).containsExactly("password-link");
    }

    @Test
    void whatIsWrongIsSaidAtItsField() throws Exception {
        String two = "{\"id\":\"%s\",\"function\":\"open-program\",\"target\":\"ADM_ORG_OFC\",\"name\":\"%s\",\"place\":\"LIST\",\"style\":\"%s\",\"group\":\"%s\"}";
        wrong(PARTNERS, "buttons[0].id", "", two.formatted("read", "x", "NORMAL", ""));
        wrong(PARTNERS, "buttons[0].id", "", two.formatted("Print It", "x", "NORMAL", ""));
        wrong(PARTNERS, "buttons[1].id", "", two.formatted("a", "x", "NORMAL", "") + "," + two.formatted("a", "x", "NORMAL", ""));
        wrong(PARTNERS, "buttons[0].name", "", two.formatted("a", " ", "NORMAL", ""));
        wrong(PARTNERS, "buttons[1].style", "", two.formatted("a", "x", "MAIN", "") + "," + two.formatted("b", "x", "MAIN", ""));
        wrong(PARTNERS, "buttons[0].group", "", two.formatted("a", "x", "NORMAL", "none"));
        wrong(PARTNERS, "groups[0].name", "{\"id\":\"g\",\"name\":\"\"}", two.formatted("a", "x", "NORMAL", "g"));
        wrong(PARTNERS, "buttons[0].names", "", two.formatted("a", "x", "NORMAL", "").replace("\"style\"", "\"names\":{\"xx\":\"y\"},\"style\""));
        refused(409, "programOfProduct", "PUT", PARTNERS, system, body(PARTNERS, "", "").replace("\"groups\"", "\"controls\":[],\"groups\""));
        refused(404, "notFound", "GET", "/api/system/programs/SAL_CTR_CTR/buttons", system, null);
        refused(401, "unauthenticated", "GET", PARTNERS, admin, null);
    }

    /** Every function asks for a right that the product has, and every button of a page can be given to a role. */
    @Test
    void whatThePagesDeclareFitsTheControls() {
        var controls = TenantContext.call("acme", () -> jdbc.sql("select program_code || ' ' || code from platform.program_control where program_code is not null").query(String.class).list());
        for (String code : List.of("ADM_ORG_USR", "ADM_ORG_OFC", "MDM_CMP_PTN", "MDM_LOC_LCN", "ACC_OPR_DFM", "ACC_OPR_DFG")) {
            var page = pages.of(code);
            assertThat(page.places()).as(code).isNotEmpty();
            page.functions().forEach(function -> assertThat(controls).containsAll(function.rights().stream().map(right -> code + " " + right).toList()));
            String thing = controls.stream().filter(one -> one.startsWith(code) && one.endsWith(":read")).findFirst().orElseThrow().replace(":read", "");
            page.buttons().forEach(button -> assertThat(controls).contains(thing + ":" + button.id()));
        }
    }
}
