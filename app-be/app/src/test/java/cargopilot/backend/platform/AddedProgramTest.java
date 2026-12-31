package cargopilot.backend.platform;

import static org.assertj.core.api.Assertions.assertThat;

import cargopilot.backend.catalog.TestDatabases;
import cargopilot.backend.common.tenancy.TenantContext;
import java.util.ArrayList;
import java.util.List;
import javax.sql.DataSource;
import org.flywaydb.core.Flyway;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.jdbc.datasource.DriverManagerDataSource;
import tools.jackson.databind.JsonNode;

/** Programs and buttons that the system administrator adds. AC numbers: app-document/01-business/menu-and-programs.md. */
class AddedProgramTest extends CompanyTest {
    private static final String PROGRAMS = "/api/system/programs";
    private static final String MENU = "/api/system/menu";
    private static final String CODE = "MDM_CMP_ZZZ";
    private static final String BUTTONS = "[{\"code\":\"visit:read\",\"name\":\"See visits\"},{\"code\":\"visit:write\",\"name\":\"Plan\",\"names\":{\"vi\":\"Sua\"}}]";

    @Autowired
    JdbcClient jdbc;

    @Autowired
    @Qualifier("catalog")
    DataSource catalog;

    private String system;

    @BeforeEach
    void signIn() throws Exception {
        system = systemToken("sysadmin");
    }

    /** The other tests share the catalog. */
    @AfterEach
    void takeAway() throws Exception {
        for (JsonNode pack : done("GET", "/api/system/packages?size=100", system, null)) {
            if (pack.path("programs").toString().contains(CODE)) {
                sell(pack.path("id").asLong(), "\"MDM_CMP_PTN\"");
            }
        }
        for (JsonNode program : done("GET", PROGRAMS, system, null)) {
            if (program.path("own").asBoolean()) {
                done("DELETE", PROGRAMS + "/" + program.path("code").asString(), system, null);
            }
        }
    }

    private JsonNode add(String code, String more) throws Exception {
        var reply = call("POST", PROGRAMS, system, "{\"code\":\"%s\",\"name\":\"Visits\"%s}".formatted(code, more));
        assertThat(reply.status()).as(reply.body().toString()).isEqualTo(201);
        return reply.body().path("data");
    }

    private JsonNode change(String fields) throws Exception {
        return done("PUT", PROGRAMS + "/" + CODE, system, "{%s,\"version\":%d}".formatted(fields, find(PROGRAMS, CODE).path("version").asInt()));
    }

    private JsonNode arrange(String fields) throws Exception {
        return done("PUT", MENU + "/PROGRAM/" + CODE, system, "{%s,\"version\":%s}".formatted(fields, find(MENU, CODE).path("version")));
    }

    private void sell(long id, String programs) throws Exception {
        String path = "/api/system/packages/" + id;
        var pack = done("GET", path, system, null);
        done("PUT", path, system, "{\"name\":\"x\",\"maxUsers\":9,\"programs\":[%s],\"version\":%d}".formatted(programs, pack.path("version").asInt()));
    }

    private JsonNode find(String path, String code) throws Exception {
        for (JsonNode one : done("GET", path, system, null)) {
            if (one.path("code").asString().equals(code)) {
                return one;
            }
        }
        return json.nullNode();
    }

    private JsonNode seen(String token, String code) throws Exception {
        for (JsonNode one : done("GET", "/api/context", token, null).path("programs")) {
            if (one.path("code").asString().equals(code)) {
                return one;
            }
        }
        return json.nullNode();
    }

    private void refusedField(String field, String method, String path, String body) throws Exception {
        var reply = call(method, path, system, body);
        assertThat(reply.status() + " " + reply.body().path("code").asString() + " " + reply.body().path("fields").findValuesAsString("name")).as(body).isEqualTo("400 validation [" + field + "]");
    }

    private String lastLog() {
        return JdbcClient.create(catalog).sql("select action || ' ' || created_by || ' ' || coalesce(before_value::text, '-') || ' ' || coalesce(after_value::text, '-') from catalog.audit_log order by id desc limit 1")
                .query(String.class).single();
    }

    @Test
    void ac17And19And20AnAddedProgramIsArrangedLikeAnyOtherAndGoesAgain() throws Exception {
        var added = add(CODE, "");
        assertThat(added.toString()).isEqualTo("{\"code\":\"MDM_CMP_ZZZ\",\"alias\":null,\"name\":\"Visits\",\"active\":true,\"fixed\":false,\"own\":true,"
                + "\"reserved\":false,\"sold\":true,\"url\":null,\"packages\":0,\"controls\":[],\"buttons\":[],\"version\":0}");
        assertThat(lastLog()).startsWith("ADD_PROGRAM sysadmin - ").contains(CODE);
        assertThat(find(PROGRAMS, CODE)).isEqualTo(added);
        var group = new ArrayList<String>();
        done("GET", MENU, system, null).forEach(entry -> {
            if (entry.path("parentCode").asString("").equals("MDM_CMP")) {
                group.add(entry.path("code").asString());
            }
        });
        assertThat(group).endsWith(CODE);
        assertThat(find(MENU, CODE).path("hidden").asBoolean()).as("until the standard shows it").isTrue();

        // The company is opened after it was added, so its list and that of the catalog are compared with an added program there.
        long id = open("addedto", 9, null);
        open("addednot", 9, null);
        String admin = token("addedto", "admin");
        assertThat(seen(admin, CODE).isNull()).isTrue();
        sell(id, "\"MDM_CMP_PTN\",\"MDM_CMP_ZZZ\"");
        assertThat(seen(admin, CODE).path("name").asString()).isEqualTo("Visits");
        assertThat(seen(admin, CODE).path("hidden").asBoolean()).as("AC-27").isTrue();
        assertThat(arrange("\"hidden\":false").path("changed")).as("nothing to go back to").isEmpty();
        assertThat(seen(admin, CODE).path("hidden").asBoolean()).isFalse();
        assertThat(seen(tokenFor("addedto", "viewer"), CODE).isNull()).as("no button, so no role has it").isTrue();
        assertThat(seen(token("addednot", "admin"), CODE).isNull()).isTrue();

        change("\"name\":\"Calls\"");
        arrange("\"parentCode\":\"ADM_ORG\"");
        assertThat(seen(admin, CODE).path("name").asString()).isEqualTo("Calls");
        assertThat(seen(admin, CODE).path("group").path("code").asString()).isEqualTo("ADM_ORG");
        change("\"active\":false");
        assertThat(seen(admin, CODE).isNull()).isTrue();
        change("\"active\":true");
        assertThat(seen(admin, CODE).isNull()).isFalse();

        refused(409, "programInPackage", "DELETE", PROGRAMS + "/" + CODE, system, null);
        sell(id, "\"MDM_CMP_PTN\"");
        done("DELETE", PROGRAMS + "/" + CODE, system, null);
        assertThat(lastLog()).startsWith("DELETE_PROGRAM sysadmin {").endsWith("} -");
        assertThat(find(PROGRAMS, CODE).isNull()).isTrue();
        assertThat(find(MENU, CODE).isNull()).isTrue();
        refused(404, "notFound", "DELETE", PROGRAMS + "/" + CODE, system, null);
        refused(409, "programOfProduct", "DELETE", PROGRAMS + "/MDM_CMP_PTN", system, null);
    }

    @Test
    void ac31TheCodeOfAnAddedProgramChangesAndPackagesKeepIt() throws Exception {
        String other = "ADM_ORG_ZZZ";
        String starting = "/api/system/starting-roles/VIEWER/controls";
        add(CODE, ",\"controls\":" + BUTTONS);
        arrange("\"hidden\":false,\"name\":\"Shown\",\"icon\":\"star\",\"sortOrder\":3");
        done("PUT", starting, system, "{\"controls\":[\"partner:read\",\"location:read\",\"visit:read\"],\"version\":%d}".formatted(done("GET", starting, system, null).path("version").asInt()));

        refusedField("newCode", "PUT", PROGRAMS + "/" + CODE, "{\"newCode\":\"wrong\",\"version\":0}");
        refusedField("newCode", "PUT", PROGRAMS + "/" + CODE, "{\"newCode\":\"ZZZ_CMP_ONE\",\"version\":0}");
        refusedField("newCode", "PUT", PROGRAMS + "/" + CODE, "{\"newCode\":\"MDM_CMP_PTN\",\"version\":0}");
        refusedField("changed[0].newCode", "POST", PROGRAMS + "/changes", "{\"changed\":[{\"code\":\"%s\",\"newCode\":\"MDM_CMP_PTN\",\"version\":0}]}".formatted(CODE));

        var changed = done("POST", PROGRAMS + "/changes", system, "{\"changed\":[{\"code\":\"%s\",\"newCode\":\"%s\",\"name\":\"Calls\",\"version\":0}]}".formatted(CODE, other)).get(0);
        assertThat(changed.path("code").asString() + " " + changed.path("name").asString()).isEqualTo(other + " Calls");
        assertThat(changed.path("controls").findValuesAsString("code")).containsExactly("visit:read", "visit:write");
        assertThat(changed).isEqualTo(find(PROGRAMS, other));
        assertThat(lastLog()).startsWith("CHANGE_PROGRAM").contains(CODE, other);
        assertThat(find(PROGRAMS, CODE).isNull() && find(MENU, CODE).isNull()).isTrue();
        var place = find(MENU, other);
        assertThat(place.path("name").asString() + " " + place.path("icon").asString() + " " + place.path("hidden").asBoolean() + " " + place.path("parentCode").asString()).isEqualTo("Shown star false ADM_ORG");
        assertThat(place.path("sortOrder").asInt()).as("at the end of its new group").isGreaterThan(find(MENU, "ADM_ORG_ROL").path("sortOrder").asInt());
        var rights = done("GET", starting, system, null);
        assertThat(given(rights)).contains("visit:read");
        done("PUT", starting, system, "{\"controls\":[\"partner:read\",\"location:read\"],\"version\":%d}".formatted(rights.path("version").asInt()));

        long id = open("renamed", 9, null);
        sell(id, "\"MDM_CMP_PTN\",\"" + other + "\"");
        try {
            done("PUT", PROGRAMS + "/" + other, system, "{\"newCode\":\"%s\",\"version\":%d}".formatted(CODE, find(PROGRAMS, other).path("version").asInt()));
            assertThat(done("GET", "/api/system/packages/" + id, system, null).path("programs").toString()).contains(CODE).doesNotContain(other);
            assertThat(find(PROGRAMS, CODE).path("controls").findValuesAsString("code")).containsExactly("visit:read", "visit:write");
        } finally {
            sell(id, "\"MDM_CMP_PTN\"");
        }
    }

    /** ADR 0030 */
    @Test
    void ac20AnAddedProgramIsDeletedWithTheRestOfTheTable() throws Exception {
        add(CODE, "");
        String path = PROGRAMS + "/changes";
        String body = "{\"changed\":[],\"deleted\":[{\"code\":\"%s\",\"version\":%d}]}";
        int version = find(PROGRAMS, CODE).path("version").asInt();
        refusedField("deleted[0].code", "POST", path, body.formatted("MDM_CMP_PTN", find(PROGRAMS, "MDM_CMP_PTN").path("version").asInt()));
        refused(409, "staleVersion", "POST", path, system, body.formatted(CODE, version + 1));
        long id = done("GET", "/api/system/packages?size=100", system, null).get(0).path("id").asLong();
        var had = done("GET", "/api/system/packages/" + id, system, null);
        sell(id, "\"MDM_CMP_PTN\",\"" + CODE + "\"");
        refusedField("deleted[0].code", "POST", path, body.formatted(CODE, find(PROGRAMS, CODE).path("version").asInt()));
        done("PUT", "/api/system/packages/" + id, system, "{\"name\":%s,\"maxUsers\":%s,\"programs\":%s,\"version\":%d}".formatted(
                had.path("name"), had.path("maxUsers"), had.path("programs"), had.path("version").asInt() + 1));
        assertThat(done("POST", path, system, body.formatted(CODE, find(PROGRAMS, CODE).path("version").asInt()))).isEmpty();
        assertThat(find(PROGRAMS, CODE).isNull()).isTrue();
        assertThat(lastLog()).startsWith("DELETE_PROGRAM sysadmin {").endsWith("} -");
    }

    /** Two of one group keep the order in which they were typed, and one that is wrong stops the whole table. */
    @Test
    void ac34ProgramsAreAddedWithTheRestOfTheTable() throws Exception {
        String path = PROGRAMS + "/changes";
        String other = "MDM_CMP_ZZZ_002";
        String body = "{\"added\":[{\"code\":\"%s\",\"name\":\"Second\"},{\"code\":\"%s\",\"name\":\"First\"}],\"changed\":[]}";
        refusedField("added[1].code", "POST", path, body.formatted(other, "MDM_CMP_PTN"));
        refusedField("added[1].code", "POST", path, body.formatted(other, other));
        refusedField("added[1].code", "POST", path, body.formatted(other, "ZZZ_CMP_ONE"));
        refusedField("added[0].name", "POST", path, "{\"added\":[{\"code\":\"%s\",\"name\":\" \"}],\"changed\":[]}".formatted(CODE));
        assertThat(find(PROGRAMS, other).isNull()).isTrue();
        try {
            var added = done("POST", path, system, body.formatted(other, CODE));
            assertThat(added.findValuesAsString("name")).containsExactly("Second", "First");
            assertThat(find(MENU, CODE).path("hidden").asBoolean()).isTrue();
            assertThat(find(MENU, CODE).path("sortOrder").asInt()).isLessThan(find(MENU, other).path("sortOrder").asInt());
            assertThat(lastLog()).startsWith("ADD_PROGRAM sysadmin - {");
        } finally {
            for (String code : List.of(CODE, other)) {
                call("DELETE", PROGRAMS + "/" + code, system, null);
            }
        }
    }

    @Test
    void ac18WrongCodesAreRefusedAndReservedOnesAreNot() throws Exception {
        for (String code : List.of("mdm_cmp_zzz", "MDM_CMP", "MDM_CMP_ZZZZ", "MDM_CMP_NEW", "MDM_CMP_ZZZ_001", "MDM_CMP_ZZZ_2", "MDM_CMP_ZZZ_100", "MDM_ZZZ_ONE", "ZZZ_CMP_ONE")) {
            refusedField("code", "POST", PROGRAMS, "{\"code\":\"%s\",\"name\":\"x\"}".formatted(code));
        }
        refusedField("name", "POST", PROGRAMS, "{\"code\":\"%s\",\"name\":\" \"}".formatted(CODE));
        refused(409, "conflict", "POST", PROGRAMS, system, "{\"code\":\"MDM_CMP_PTN\",\"name\":\"x\"}");
        add("MDM_CMP_ZZZ_002", "");
        refused(409, "conflict", "POST", PROGRAMS, system, "{\"code\":\"MDM_CMP_ZZZ_002\",\"name\":\"x\"}");

        // Reserved by the product for a screen that is not built, and hidden until now.
        String admin = token("acme", "admin");
        assertThat(find(MENU, "OCE_MST_OEM").path("hidden").asBoolean()).isTrue();
        add("OCE_MST_OEM", "");
        assertThat(find(MENU, "OCE_MST_OEM").path("hidden").asBoolean()).isTrue();
        assertThat(find(MENU, "OCE_MST_OEM").path("name").asString()).isEqualTo("Visits");
        assertThat(seen(admin, "OCE_MST_OEM").isNull()).as("acme did not buy it").isTrue();
        done("DELETE", PROGRAMS + "/OCE_MST_OEM", system, null);
        assertThat(find(MENU, "OCE_MST_OEM").path("hidden").asBoolean()).isTrue();
    }

    @Test
    void ac26TheListHasWhatTheProductReservesAndNobodyCanSellIt() throws Exception {
        String code = "OCE_MST_OEM";
        var all = done("GET", PROGRAMS, system, null);
        var inMenu = new ArrayList<String>();
        done("GET", MENU, system, null).forEach(entry -> {
            if (entry.path("kind").asString().equals("PROGRAM")) {
                inMenu.add(entry.path("code").asString());
            }
        });
        var codes = new ArrayList<String>();
        all.forEach(program -> codes.add(program.path("code").asString()));
        assertThat(codes).hasSizeGreaterThan(200).containsExactlyInAnyOrderElementsOf(inMenu);
        var reserved = find(PROGRAMS, code);
        assertThat(reserved.toString()).isEqualTo(("{\"code\":\"OCE_MST_OEM\",\"alias\":null,\"name\":%s,\"active\":false,\"fixed\":false,\"own\":false,\"reserved\":true,"
                + "\"sold\":false,\"url\":null,\"packages\":0,\"controls\":[],\"buttons\":[],\"version\":null}").formatted(find(MENU, code).path("name")));

        refused(404, "notFound", "PUT", PROGRAMS + "/" + code, system, "{\"active\":true,\"version\":0}");
        refused(404, "notFound", "DELETE", PROGRAMS + "/" + code, system, null);
        refusedField("programs", "POST", "/api/system/packages", "{\"code\":\"RESERVED\",\"name\":\"x\",\"maxUsers\":1,\"programs\":[\"%s\"]}".formatted(code));

        // The name follows the standard menu, like that of any other.
        done("PUT", MENU + "/PROGRAM/" + code, system, "{\"name\":\"Later\"}");
        assertThat(find(PROGRAMS, code).path("name").asString()).isEqualTo("Later");
        done("DELETE", MENU + "/PROGRAM/" + code, system, null);

        assertThat(add(code, "").path("reserved").asBoolean()).isFalse();
        assertThat(done("GET", PROGRAMS, system, null)).as("once, not twice").hasSize(all.size());
        done("DELETE", PROGRAMS + "/" + code, system, null);
        assertThat(find(PROGRAMS, code)).isEqualTo(reserved);
    }

    @Test
    void ac22And23And25ButtonsAreGivenToRolesAndTakenBack() throws Exception {
        add(CODE, ",\"controls\":" + BUTTONS);
        assertThat(find(PROGRAMS, CODE).path("controls").toString()).isEqualTo("[{\"code\":\"visit:read\",\"name\":\"See visits\",\"names\":{}},{\"code\":\"visit:write\",\"name\":\"Plan\",\"names\":{\"vi\":\"Sua\"}}]");
        String starting = "/api/system/starting-roles/VIEWER/controls";
        var before = done("GET", starting, system, null);
        assertThat(before.path("controls").findValuesAsString("code")).contains("visit:read", "visit:write");
        try {
            var ticked = done("PUT", starting, system, "{\"controls\":[\"partner:read\",\"visit:write\"],\"version\":%d}".formatted(before.path("version").asInt()));
            assertThat(given(ticked)).containsExactlyInAnyOrder("partner:read", "visit:read", "visit:write");
            open("addedthird", 9, null);
            assertThat(TenantContext.call("addedthird", () -> jdbc.sql("select permission from platform.role_permission where role_code = 'VIEWER'").query(String.class).list()))
                    .containsExactlyInAnyOrder("partner:read", "visit:read", "visit:write");

            // A company that exists already.
            String admin = token("globex", "admin");
            String viewer = tokenFor("globex", "viewer");
            String path = "/api/roles/" + role(admin, "VIEWER") + "/controls";
            var table = done("GET", path, admin, null);
            assertThat(table.path("controls").findValuesAsString("code")).doesNotContain("visit:read");
            refused(403, "notInPackage", "PUT", path, admin, "{\"controls\":[\"visit:write\"],\"version\":%d}".formatted(table.path("role").path("version").asInt()));
            long id = packageOf("globex");
            var had = done("GET", "/api/system/packages/" + id, system, null);
            try {
                sellTo(had, CODE);
                assertThat(seen(admin, CODE).path("controls").findValuesAsString("code")).containsExactly("visit:read", "visit:write");
                assertThat(seen(viewer, CODE).isNull()).isTrue();
                assertThat(done("GET", path, admin, null).path("controls").findValuesAsString("code")).contains("visit:read", "visit:write");
                assertThat(given(allow(admin, "VIEWER", "\"partner:read\",\"visit:write\""))).containsExactlyInAnyOrder("partner:read", "visit:read", "visit:write");
                assertThat(seen(viewer, CODE).path("controls").toString()).isEqualTo("[{\"code\":\"visit:read\",\"name\":\"See visits\"},{\"code\":\"visit:write\",\"name\":\"Plan\"}]");
                assertThat(done("GET", "/api/programs", admin, null).findValuesAsString("code")).contains(CODE, "visit:write");
                // It opens no call.
                refused(403, "forbidden", "GET", "/api/users", viewer, null);

                change("\"controls\":[{\"code\":\"visit:read\",\"name\":\"Look\"}]");
                assertThat(lastLog()).startsWith("CHANGE_PROGRAM").contains("visit:write (Plan; vi: Sua)", "visit:read (Look)");
                assertThat(seen(viewer, CODE).path("controls").toString()).isEqualTo("[{\"code\":\"visit:read\",\"name\":\"Look\"}]");
                assertThat(done("GET", "/api/context", viewer, null).path("permissions").toString()).doesNotContain("visit:write");
                assertThat(given(done("GET", starting, system, null))).containsExactlyInAnyOrder("partner:read", "visit:read");
                assertThat(given(allow(admin, "VIEWER", "\"partner:read\""))).containsExactly("partner:read");
                assertThat(TenantContext.call("globex", () -> jdbc.sql("select permission from platform.role_permission where role_code = 'VIEWER'").query(String.class).list()))
                        .as("the code that was removed went when the role was saved").containsExactly("partner:read");
            } finally {
                allow(admin, "VIEWER", "\"partner:read\",\"location:read\"");
                sellTo(had, null);
            }
        } finally {
            int now = done("GET", starting, system, null).path("version").asInt();
            done("PUT", starting, system, "{\"controls\":[\"partner:read\",\"location:read\"],\"version\":%d}".formatted(now));
        }
    }

    private long packageOf(String tenant) throws Exception {
        String code = done("GET", "/api/system/tenants/" + tenant, system, null).path("subscriptions").get(0).path("packageCode").asString();
        return find("/api/system/packages?size=100", code).path("id").asLong();
    }

    /** The package as it was, with one program more or without it. */
    private void sellTo(JsonNode had, String more) throws Exception {
        String path = "/api/system/packages/" + had.path("id").asLong();
        var programs = new ArrayList<String>();
        had.path("programs").forEach(program -> programs.add(program.asString()));
        if (more != null) {
            programs.add(more);
        }
        done("PUT", path, system, "{\"name\":%s,\"maxUsers\":%d,\"programs\":%s,\"version\":%d}".formatted(had.path("name"), had.path("maxUsers").asInt(),
                json.writeValueAsString(programs), done("GET", path, system, null).path("version").asInt()));
    }

    @Test
    void ac24AButtonNeverHandsOutARightOfTheProduct() throws Exception {
        String body = "{\"code\":\"MDM_CMP_ZZZ\",\"name\":\"x\",\"controls\":[%s]}";
        String one = "{\"code\":\"%s\",\"name\":\"x\"}";
        refusedField("controls[0].code", "POST", PROGRAMS, body.formatted(one.formatted("user:write")));
        refusedField("controls[1].code", "POST", PROGRAMS, body.formatted(one.formatted("visit:read") + "," + one.formatted("role:write")));
        refusedField("controls[1].code", "POST", PROGRAMS, body.formatted(one.formatted("visit:read") + "," + one.formatted("visit:read")));
        refusedField("controls[1].code", "POST", PROGRAMS, body.formatted(one.formatted("visit:read") + "," + one.formatted("other:write")));
        refusedField("controls[0].code", "POST", PROGRAMS, body.formatted(one.formatted("VISIT")));
        // Its read would be that of the users.
        refusedField("controls", "POST", PROGRAMS, body.formatted(one.formatted("user:invent")));
        refusedField("controls", "POST", PROGRAMS, body.formatted(one.formatted("visit:write")));
        assertThat(find(PROGRAMS, CODE).isNull()).as("a refusal stores nothing").isTrue();

        add(CODE, ",\"controls\":" + BUTTONS);
        refusedField("controls[0].code", "POST", PROGRAMS, "{\"code\":\"MDM_CMP_ZZY\",\"name\":\"x\",\"controls\":[%s]}".formatted(one.formatted("visit:read")));
        int version = find(PROGRAMS, "MDM_CMP_PTN").path("version").asInt();
        refused(409, "programOfProduct", "PUT", PROGRAMS + "/MDM_CMP_PTN", system, "{\"controls\":[],\"version\":%d}".formatted(version));
    }

    @Test
    void ac35ButtonsAreSavedWithTheWholeTable() throws Exception {
        String path = PROGRAMS + "/changes";
        String other = "MDM_CMP_ZZY";
        String two = "{\"added\":[{\"code\":\"%s\",\"name\":\"Second\",\"controls\":[{\"code\":\"%s\",\"name\":\"Open\"}]},{\"code\":\"%s\",\"name\":\"First\",\"controls\":%s}],\"changed\":[]}";
        refusedField("added[1].controls[0].code", "POST", path, two.formatted(other, "visit:read", CODE, BUTTONS));
        refusedField("added[0].controls[0].code", "POST", path, two.formatted(other, "user:read", CODE, BUTTONS));
        refusedField("added[0].controls", "POST", path, two.formatted(other, "tour:write", CODE, BUTTONS));
        assertThat(find(PROGRAMS, CODE).isNull()).as("a refusal stores nothing").isTrue();
        try {
            done("POST", path, system, two.formatted(other, "tour:read", CODE, BUTTONS));
            var added = find(PROGRAMS, CODE);
            assertThat(added.path("controls").findValuesAsString("code")).containsExactly("visit:read", "visit:write");

            String change = "{\"changed\":[{\"code\":\"%s\",\"controls\":%s,\"version\":%d}]}";
            int version = added.path("version").asInt();
            refusedField("changed[0].controls[0].code", "POST", path, change.formatted(CODE, "[{\"code\":\"tour:read\",\"name\":\"x\"}]", version));
            refusedField("changed[0].controls", "POST", path, change.formatted("MDM_CMP_PTN", "[]", find(PROGRAMS, "MDM_CMP_PTN").path("version").asInt()));
            done("POST", path, system, change.formatted(CODE, "[{\"code\":\"visit:read\",\"name\":\"Look\"}]", version));
            assertThat(find(PROGRAMS, CODE).path("controls").findValuesAsString("name")).containsExactly("Look");
            assertThat(find(PROGRAMS, CODE).path("version").asInt()).isGreaterThan(version);
        } finally {
            if (!find(PROGRAMS, other).isNull()) {
                done("DELETE", PROGRAMS + "/" + other, system, null);
            }
        }
    }

    /** Everything goes on knowing one of the product by its own code: the menu, packages, rights and the database of each company. */
    @Test
    void ac36TheCodeOfEveryProgramCanBeChanged() throws Exception {
        String admin = token("acme", "admin");
        String changes = PROGRAMS + "/changes";
        String change = "{\"changed\":[{\"code\":\"MDM_CMP_PTN\",\"newCode\":\"%s\",\"version\":%d}]}";
        assertThat(seen(admin, "MDM_CMP_PTN").path("alias").isNull()).isTrue();
        // A code that is shown already, also one that the product only reserves, and what is no code.
        for (String wrong : List.of("MDM_LOC_LCN", "SAL_CTR_CTR", "partners")) {
            refusedField("changed[0].newCode", "POST", changes, change.formatted(wrong, versionOf("MDM_CMP_PTN")));
        }
        try {
            // Its area and group need not exist: its place is that of the menu.
            var saved = done("POST", changes, system, change.formatted("PAR_TNR_LST", versionOf("MDM_CMP_PTN"))).get(0);
            assertThat(saved.path("code").asString() + " " + saved.path("alias").asString()).isEqualTo("MDM_CMP_PTN PAR_TNR_LST");
            assertThat(lastLog()).startsWith("CHANGE_PROGRAM").contains("PAR_TNR_LST");
            assertThat(find(MENU, "MDM_CMP_PTN").path("alias").asString()).isEqualTo("PAR_TNR_LST");
            assertThat(seen(admin, "MDM_CMP_PTN").path("alias").asString()).isEqualTo("PAR_TNR_LST");
            assertThat(done("GET", "/api/partners", admin, null)).isNotEmpty();
            refusedField("code", "POST", PROGRAMS, "{\"code\":\"PAR_TNR_LST\",\"name\":\"x\"}");
            // Two change places in one save.
            String swap = "{\"changed\":[{\"code\":\"MDM_CMP_PTN\",\"newCode\":\"%s\",\"version\":%d},{\"code\":\"MDM_LOC_LCN\",\"newCode\":\"%s\",\"version\":%d}]}";
            done("POST", changes, system, swap.formatted("MDM_LOC_LCN", versionOf("MDM_CMP_PTN"), "MDM_CMP_PTN", versionOf("MDM_LOC_LCN")));
            assertThat(seen(admin, "MDM_LOC_LCN").path("alias").asString()).isEqualTo("MDM_CMP_PTN");
            // An added one can have the code that one of the product had.
            done("POST", changes, system, swap.formatted("PAR_TNR_LST", versionOf("MDM_CMP_PTN"), "PAR_TNR_TWO", versionOf("MDM_LOC_LCN")));
            add(CODE, "");
            var added = done("PUT", PROGRAMS + "/" + CODE, system, "{\"newCode\":\"MDM_CMP_PTN\",\"version\":0}");
            assertThat(added.path("code").asString() + " " + added.path("alias").asString()).isEqualTo(CODE + " MDM_CMP_PTN");
            done("DELETE", PROGRAMS + "/" + CODE, system, null);
        } finally {
            String back = "{\"changed\":[{\"code\":\"MDM_CMP_PTN\",\"newCode\":\"MDM_CMP_PTN\",\"version\":%d},{\"code\":\"MDM_LOC_LCN\",\"newCode\":\"MDM_LOC_LCN\",\"version\":%d}]}";
            done("POST", changes, system, back.formatted(versionOf("MDM_CMP_PTN"), versionOf("MDM_LOC_LCN")));
        }
        assertThat(seen(admin, "MDM_CMP_PTN").path("alias").isNull()).isTrue();
        assertThat(find(PROGRAMS, "MDM_LOC_LCN").path("alias").isNull()).isTrue();
    }

    @Test
    void ac37TheUrlOfAProgramIsSetAndIsItsOwn() throws Exception {
        String admin = token("acme", "admin");
        assertThat(seen(admin, "MDM_CMP_PTN").path("url").asString()).isEqualTo("partners");
        for (String wrong : List.of("Visits", "/visits", "visits/", "visits/5", "new", "a b", "https://x")) {
            refusedField("url", "POST", PROGRAMS, "{\"code\":\"%s\",\"name\":\"x\",\"url\":\"%s\"}".formatted(CODE, wrong));
        }
        refusedField("url", "POST", PROGRAMS, "{\"code\":\"%s\",\"name\":\"x\",\"url\":\"partners\"}".formatted(CODE));
        assertThat(add(CODE, ",\"url\":\"parties/visits\"").path("url").asString()).isEqualTo("parties/visits");
        assertThat(lastLog()).contains("parties/visits");
        refusedField("changed[0].url", "POST", PROGRAMS + "/changes", "{\"changed\":[{\"code\":\"%s\",\"url\":\"partners\",\"version\":%d}]}".formatted(CODE, versionOf(CODE)));
        // Two change places in one save, also when one is of the product, and back.
        String swap = "{\"changed\":[{\"code\":\"MDM_CMP_PTN\",\"url\":\"%s\",\"version\":%d},{\"code\":\"%s\",\"url\":\"%s\",\"version\":%d}]}";
        try {
            done("POST", PROGRAMS + "/changes", system, swap.formatted("parties/visits", versionOf("MDM_CMP_PTN"), CODE, "partners", versionOf(CODE)));
            assertThat(seen(admin, "MDM_CMP_PTN").path("url").asString()).isEqualTo("parties/visits");
        } finally {
            done("POST", PROGRAMS + "/changes", system, swap.formatted("partners", versionOf("MDM_CMP_PTN"), CODE, "", versionOf(CODE)));
        }
        assertThat(find(PROGRAMS, CODE).path("url").isNull()).isTrue();
        assertThat(seen(admin, "MDM_CMP_PTN").path("url").asString()).isEqualTo("partners");
    }

    @Test
    void ac38AReservedProgramIsSetUpByItsFirstChange() throws Exception {
        String code = "SAL_CTR_CTR";
        String changes = PROGRAMS + "/changes";
        var reserved = find(PROGRAMS, code);
        var inMenu = find(MENU, code);
        assertThat(inMenu.path("names").path("vi").asString()).isNotEmpty();
        String change = "{\"changed\":[{\"code\":\"" + code + "\",%s\"version\":%s}]}";
        refusedField("changed[0].newCode", "POST", changes, change.formatted("\"newCode\":\"MDM_CMP_PTN\",", "null"));
        refusedField("changed[0].controls[0].code", "POST", changes, change.formatted("\"controls\":[{\"code\":\"user:read\",\"name\":\"x\"}],", "null"));
        refusedField("changed[0].code", "POST", changes, change.formatted("", "3"));
        assertThat(find(PROGRAMS, code)).isEqualTo(reserved);
        try {
            var saved = done("POST", changes, system, change.formatted("\"url\":\"contracts\",\"newCode\":\"SAL_CTR_ZZZ\",\"controls\":" + BUTTONS + ",", "null")).get(0);
            assertThat(saved.path("name")).isEqualTo(reserved.path("name"));
            assertThat(saved.path("url").asString() + " " + saved.path("code").asString() + " " + saved.path("alias").asString() + " " + saved.path("own") + saved.path("reserved") + saved.path("active")).isEqualTo("contracts SAL_CTR_CTR SAL_CTR_ZZZ truefalsefalse");
            assertThat(saved.path("controls").size()).isEqualTo(2);
            assertThat(find(MENU, code).path("names")).as("its names in other languages stay").isEqualTo(inMenu.path("names"));
            assertThat(find(MENU, code).path("sortOrder")).as("and its place").isEqualTo(inMenu.path("sortOrder"));
            // It is one program with another code, not a second one beside the reserved.
            assertThat(find(PROGRAMS, "SAL_CTR_ZZZ").isNull()).isTrue();
            done("POST", changes, system, change.formatted("\"newCode\":\"SAL_CTR_YYY\",", versionOf(code)));
            assertThat(find(PROGRAMS, code).path("alias").asString()).isEqualTo("SAL_CTR_YYY");
            // Somebody else who still sees it as reserved does not overwrite that.
            refused(409, "staleVersion", "POST", changes, system, change.formatted("\"active\":true,", "null"));
        } finally {
            done("DELETE", PROGRAMS + "/" + code, system, null);
        }
        assertThat(find(PROGRAMS, code)).isEqualTo(reserved);
    }

    @Test
    void ac38WhatTheStandardMenuHasOfAReservedProgramStays() throws Exception {
        String code = "SAL_CTR_ITM";
        String change = "{\"changed\":[{\"code\":\"" + code + "\",%s\"version\":null}]}";
        for (boolean renamed : new boolean[] {false, true}) {
            done("PUT", MENU + "/PROGRAM/" + code, system, "{\"name\":\"Lines\",\"icon\":\"folder\",\"hidden\":false}");
            try {
                done("POST", PROGRAMS + "/changes", system, change.formatted(renamed ? "\"name\":\"Items\"," : "\"url\":\"contract-items\","));
                var after = find(MENU, code);
                assertThat(after.path("icon").asString()).isEqualTo("folder");
                assertThat(after.path("hidden").asBoolean()).isFalse();
                assertThat(after.path("name").asString()).isEqualTo(renamed ? "Items" : "Lines");
            } finally {
                done("DELETE", PROGRAMS + "/" + code, system, null);
            }
        }
    }

    private int versionOf(String code) throws Exception {
        return find(PROGRAMS, code).path("version").asInt();
    }

    /** What the migration of a later release does, in a catalog of its own: plain inserts, as always. */
    @Test
    void ac21ALaterReleaseWithTheSameCodeTakesOver() throws Exception {
        var at = TestDatabases.empty("takeover_catalog");
        var database = new DriverManagerDataSource("jdbc:postgresql://" + at.host() + ":" + at.port() + "/takeover_catalog", "takeover_catalog", at.password());
        Flyway.configure().dataSource(database).schemas("catalog").locations("classpath:db/migration/catalog").load().migrate();
        var sql = JdbcClient.create(database);
        sql.sql("insert into catalog.program (code, name, own, sort_order, active, url, created_by, created_at, updated_by, updated_at) values "
                + "('MDM_CMP_ZZZ', 'Typed', true, 90, false, 'typed', 'a', now(), 'a', now()), ('MDM_CMP_ZZY', 'Other', true, 95, true, 'beside', 'a', now(), 'a', now())").update();
        sql.sql("insert into catalog.program_control (program_code, code, name, sort_order) values ('MDM_CMP_ZZZ', 'visit:read', 'x', 10), ('MDM_CMP_ZZZ', 'visit:odd', 'x', 20), "
                + "('MDM_CMP_ZZY', 'route:read', 'x', 10)").update();
        sql.sql("insert into catalog.starting_role_control values ('VIEWER', 'MDM_CMP_ZZZ', 'visit:read'), ('VIEWER', 'MDM_CMP_ZZY', 'route:read')").update();
        sql.sql("insert into catalog.package (code, name, max_users, created_by, created_at, updated_by, updated_at) values ('OWN', 'Own', 5, 'a', now(), 'a', now())").update();
        sql.sql("insert into catalog.package_program select p.id, g.id from catalog.package p, catalog.program g where p.code = 'OWN' and g.code = 'MDM_CMP_ZZZ'").update();

        sql.sql("insert into catalog.program (code, name, names, sold, url, created_by, created_at, updated_by, updated_at) values "
                + "('MDM_CMP_ZZX', 'Beside', '{}', true, 'beside', 'system', now(), 'system', now()), ('MDM_CMP_ZZZ', 'Released', '{\"vi\": \"Moi\"}', true, 'released', 'system', now(), 'system', now())").update();
        sql.sql("insert into catalog.program_control (program_code, code, name, sort_order) values ('MDM_CMP_ZZZ', 'visit:read', 'Open', 10), ('MDM_CMP_ZZZ', 'route:read', 'Routes', 20)").update();

        assertThat(sql.sql("select code || ' ' || name || ' ' || names || ' ' || own || ' ' || active from catalog.program where code like 'MDM\\_CMP\\_ZZ%' order by code").query(String.class).list())
                .containsExactly("MDM_CMP_ZZX Beside {} false true", "MDM_CMP_ZZY Other {} true true", "MDM_CMP_ZZZ Released {\"vi\": \"Moi\"} false true");
        assertThat(sql.sql("select code || ' ' || coalesce(url, '-') from catalog.program where code like 'MDM\\_CMP\\_ZZ%' order by code").query(String.class).list())
                .as("a url that was typed stays, and none is taken from another").containsExactly("MDM_CMP_ZZX -", "MDM_CMP_ZZY beside", "MDM_CMP_ZZZ typed");
        assertThat(sql.sql("select program_code || ' ' || code || ' ' || name from catalog.program_control where program_code like 'MDM\\_CMP\\_ZZ%' order by sort_order").query(String.class).list())
                .containsExactly("MDM_CMP_ZZZ visit:read Open", "MDM_CMP_ZZZ route:read Routes");
        assertThat(sql.sql("select g.code from catalog.package_program k join catalog.program g on g.id = k.program_id join catalog.package p on p.id = k.package_id where p.code = 'OWN'").query(String.class).list())
                .containsExactly("MDM_CMP_ZZZ");
        assertThat(sql.sql("select control_code from catalog.starting_role_control where program_code like 'MDM\\_CMP\\_ZZ%'").query(String.class).list())
                .as("the right to another program's button is not carried over").containsExactly("visit:read");
    }
}
