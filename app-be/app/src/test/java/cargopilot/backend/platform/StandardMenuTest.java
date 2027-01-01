package cargopilot.backend.platform;

import static org.assertj.core.api.Assertions.assertThat;

import cargopilot.backend.catalog.TestDatabases;
import cargopilot.backend.common.tenancy.TenantContext;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import javax.sql.DataSource;
import org.flywaydb.core.Flyway;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.jdbc.datasource.DriverManagerDataSource;
import tools.jackson.databind.JsonNode;

/** Programs, the standard menu and starting roles, set by the system administrator. AC and rule numbers: app-document/01-business/menu-and-programs.md. */
class StandardMenuTest extends CompanyTest {
    private static final String PROGRAMS = "/api/system/programs";
    private static final String MENU = "/api/system/menu";
    private static final String ROLES = "/api/system/starting-roles";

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

    private JsonNode program(String code) throws Exception {
        for (JsonNode program : done("GET", PROGRAMS, system, null)) {
            if (program.path("code").asString().equals(code)) {
                return program;
            }
        }
        throw new AssertionError("no program " + code);
    }

    private JsonNode change(String code, String fields) throws Exception {
        return done("PUT", PROGRAMS + "/" + code, system, "{%s,\"version\":%d}".formatted(fields, program(code).path("version").asInt()));
    }

    private List<String> menu(String token) throws Exception {
        var codes = new ArrayList<String>();
        done("GET", "/api/context", token, null).path("programs").forEach(program -> codes.add(program.path("code").asString()));
        return codes;
    }

    private String lastLog() {
        return JdbcClient.create(catalog).sql("select action || ' ' || created_by || ' ' || coalesce(before_value::text, '-') || ' ' || coalesce(after_value::text, '-') from catalog.audit_log order by id desc limit 1")
                .query(String.class).single();
    }

    /** Also a program that no package sells, and the token is the same all the way. */
    @Test
    void ac4AndAc28AProgramThatIsOffIsRefusedInEveryCompanyFromTheNextRequest() throws Exception {
        for (var one : List.of(List.of("MDM_CMP_PTN", "/api/partners", "viewer", "partner:read"), List.of("ADM_LOG_ACT", "/api/activities", "admin", "activity:read"))) {
            String code = one.get(0);
            var tokens = List.of(token("acme", one.get(2)), tokenFor("globex", one.get(2)));
            String admin = token("acme", "admin");
            var table = done("GET", "/api/roles/" + role(admin, "ACCOUNTANT") + "/controls", admin, null);
            assertThat(table.path("controls").findValuesAsString("code")).contains(one.get(3));
            try {
                assertThat(change(code, "\"active\":false").path("active").asBoolean()).isFalse();
                assertThat(lastLog()).startsWith("CHANGE_PROGRAM sysadmin").contains("\"active\":true", "\"active\":false");
                for (String token : tokens) {
                    refused(403, "programOff", "GET", one.get(1), token, null);
                    assertThat(menu(token)).doesNotContain(code);
                    assertThat(done("GET", "/api/context", token, null).path("permissions").toString()).doesNotContain(one.get(3));
                }
                var without = done("GET", "/api/roles/" + role(admin, "ACCOUNTANT") + "/controls", admin, null);
                assertThat(without.path("controls").findValuesAsString("code")).doesNotContain(one.get(3)).contains("user:read");
                refused(403, "programOff", "POST", "/api/roles", admin, "{\"code\":\"STD-OFF\",\"name\":\"x\",\"controls\":[\"%s\"]}".formatted(one.get(3)));
                // Rule 3: saved meanwhile, and the right is still there.
                done("PUT", "/api/roles/" + role(admin, "ACCOUNTANT") + "/controls", admin,
                        "{\"controls\":%s,\"version\":%d}".formatted(json.writeValueAsString(given(without)), without.path("role").path("version").asInt()));
            } finally {
                change(code, "\"active\":true");
            }
            for (String token : tokens) {
                assertThat(call("GET", one.get(1), token, null).status()).isEqualTo(200);
                assertThat(menu(token)).contains(code);
            }
        }
        String admin = token("acme", "admin");
        assertThat(given(done("GET", "/api/roles/" + role(admin, "ACCOUNTANT") + "/controls", admin, null))).as("kept while the program was off").contains("partner:read");
    }

    @Test
    void aProgramTellsWhatItIsAndCanBeNamed() throws Exception {
        var partners = program("MDM_CMP_PTN");
        assertThat(partners.propertyNames()).containsExactlyInAnyOrder("code", "alias", "name", "active", "fixed", "own", "reserved", "sold", "url", "packages", "controls", "buttons", "version");
        assertThat(partners.path("controls").toString()).isEqualTo("[{\"code\":\"partner:read\",\"name\":\"Open\",\"names\":{\"vi\":\"Mở\"}},{\"code\":\"partner:write\",\"name\":\"Save\",\"names\":{\"vi\":\"Lưu\"}}]");
        assertThat(partners.path("sold").asBoolean()).isTrue();
        assertThat(partners.path("packages").asInt()).isPositive();
        var users = program("ADM_ORG_USR");
        assertThat(users.path("sold").asBoolean()).isFalse();
        assertThat(users.path("fixed").asBoolean()).isTrue();
        assertThat(users.path("packages").asInt()).isZero();

        int version = partners.path("version").asInt();
        try {
            var named = change("MDM_CMP_PTN", "\"name\":\" Clients \"");
            assertThat(named.path("name").asString()).isEqualTo("Clients");
            assertThat(named.path("version").asInt()).isEqualTo(version + 1);
            assertThat(program("MDM_CMP_PTN").path("version").asInt()).isEqualTo(version + 1);
            assertThat(lastLog()).startsWith("CHANGE_PROGRAM").contains("\"name\":\"Clients\"");
            refused(409, "staleVersion", "PUT", PROGRAMS + "/MDM_CMP_PTN", system, "{\"name\":\"x\",\"version\":%d}".formatted(version));
            // AC-29: the menu follows, until it has a name of its own.
            assertThat(entry("MDM_CMP_PTN").path("name").asString()).isEqualTo("Clients");
            assertThat(menuNames(tokenFor("globex", "viewer"))).containsExactly("Clients", "Locations");
            arrange("MDM_CMP_PTN", "\"name\":\"Firms\"");
            assertThat(menuNames(tokenFor("globex", "viewer"))).containsExactly("Firms", "Locations");
            assertThat(program("MDM_CMP_PTN").path("name").asString()).isEqualTo("Clients");
            assertThat(program("MDM_CMP_PTN").path("version").asInt()).isEqualTo(version + 1);
        } finally {
            done("DELETE", MENU + "/PROGRAM/MDM_CMP_PTN", system, null);
            assertThat(entry("MDM_CMP_PTN").path("hidden").asBoolean()).as("AC-27: back to the product, and still shown").isFalse();
            change("MDM_CMP_PTN", "\"name\":\"Trade partners\"");
        }
        assertThat(entry("MDM_CMP_PTN").path("name").asString()).isEqualTo("Trade partners");
        assertThat(program("MDM_CMP_PTN").path("version").asInt()).isEqualTo(version + 2);

        refused(409, "menuNeeded", "PUT", PROGRAMS + "/ADM_ORG_USR", system, "{\"active\":false,\"version\":%d}".formatted(program("ADM_ORG_USR").path("version").asInt()));
        refused(404, "notFound", "PUT", PROGRAMS + "/OCE_MST_OEM", system, "{\"active\":false,\"version\":0}");
        refused(400, "validation", "PUT", PROGRAMS + "/MDM_CMP_PTN", system, "{\"name\":\" \",\"version\":%d}".formatted(version + 2));
    }

    /** ADR 0030 */
    @Test
    void aTableOfProgramsIsSavedAsAWhole() throws Exception {
        String path = PROGRAMS + "/changes";
        String row = "{\"code\":\"%s\",%s,\"version\":%d}";
        int partners = program("MDM_CMP_PTN").path("version").asInt();
        int locations = program("MDM_LOC_LCN").path("version").asInt();
        String viewer = tokenFor("globex", "viewer");
        try {
            var saved = done("POST", path, system, "{\"changed\":[%s,%s]}".formatted(row.formatted("MDM_LOC_LCN", "\"name\":\" Ports \"", locations),
                    row.formatted("MDM_CMP_PTN", "\"name\":\"Clients\",\"active\":false", partners)));
            assertThat(saved).extracting(one -> one.path("code").asString() + " " + one.path("name").asString() + " " + one.path("active").asBoolean()).containsExactly("MDM_LOC_LCN Ports true", "MDM_CMP_PTN Clients false");
            assertThat(saved.get(0).path("version").asInt()).isEqualTo(locations + 1);
            assertThat(lastLog()).startsWith("CHANGE_PROGRAM").contains("Clients");
            refused(403, "programOff", "GET", "/api/partners", viewer, null);

            String before = done("GET", PROGRAMS, system, null).toString();
            int now = program("MDM_CMP_PTN").path("version").asInt();
            String fine = row.formatted("MDM_LOC_LCN", "\"name\":\"Lost\"", locations + 1);
            rowsRefused(400, "validation", path, system, "{\"changed\":[%s,%s,%s,%s,%s]}".formatted(fine, fine, row.formatted("OCE_MST_OEM", "\"name\":\"x\"", 0),
                    row.formatted("ADM_ORG_USR", "\"active\":false", program("ADM_ORG_USR").path("version").asInt()), row.formatted("MDM_CMP_PTN", "\"name\":\" \"", now)),
                    "changed[1].code invalid", "changed[2].code invalid", "changed[3].active menuNeeded", "changed[4].name NotBlank");
            rowsRefused(409, "staleVersion", path, system, "{\"changed\":[%s,%s]}".formatted(fine, row.formatted("MDM_CMP_PTN", "\"active\":true", partners)), "changed[1].version staleVersion");
            refused(400, "validation", "POST", path, system, "{}");
            assertThat(done("GET", PROGRAMS, system, null).toString()).isEqualTo(before);
        } finally {
            change("MDM_CMP_PTN", "\"active\":true,\"name\":\"Trade partners\"");
            change("MDM_LOC_LCN", "\"name\":\"Locations\"");
        }
        assertThat(call("GET", "/api/partners", viewer, null).status()).isEqualTo(200);
    }

    /** ADR 0030 */
    @Test
    void aTableOfTheStandardMenuIsSavedAsAWhole() throws Exception {
        String path = MENU + "/changes";
        String before = unversioned();
        int version = program("MDM_CMP_PTN").path("version").asInt();
        int place = entry("MDM_CMP_PTN").path("version").asInt();
        try {
            var saved = done("POST", path, system, """
                    {"added":[{"kind":"GROUP","code":"S_WHOLE","parentCode":"MDM","name":"Whole","sortOrder":1}],
                     "changed":[{"kind":"PROGRAM","code":"MDM_CMP_PTN","parentCode":"S_WHOLE","name":"Clients","version":%d},{"kind":"GROUP","code":"MDM_CMP","hidden":true}]}""".formatted(place));
            assertThat(saved).extracting(one -> one.path("code").asString()).containsExactly("S_WHOLE", "MDM_CMP_PTN", "MDM_CMP");
            assertThat(program("MDM_CMP_PTN").path("version").asInt()).as("only the menu changed").isEqualTo(version);
            assertThat(menuNames(tokenFor("globex", "viewer"))).contains("Clients");
            assertThat(lastLog()).startsWith("CHANGE_MENU");
            String now = done("GET", MENU, system, null).toString();
            rowsRefused(409, "staleVersion", path, system, "{\"added\":[],\"changed\":[{\"kind\":\"AREA\",\"code\":\"MDM\",\"name\":\"Lost\"},{\"kind\":\"GROUP\",\"code\":\"MDM_CMP\",\"hidden\":false}]}", "changed[1].version staleVersion");
            assertThat(done("GET", MENU, system, null).toString()).isEqualTo(now);
            // Emptied and deleted in one save.
            var left = done("POST", path, system, """
                    {"added":[],"changed":[{"kind":"PROGRAM","code":"MDM_CMP_PTN","parentCode":"MDM_CMP","version":%d}],"deleted":[{"kind":"GROUP","code":"S_WHOLE","version":0}]}""".formatted(place + 1));
            assertThat(left).extracting(one -> one.path("code").asString()).containsExactly("MDM_CMP_PTN");
            assertThat(entry("S_WHOLE").isNull()).isTrue();
            assertThat(lastLog()).startsWith("CHANGE_MENU").endsWith("} -");
        } finally {
            for (String entry : List.of("PROGRAM/MDM_CMP_PTN", "GROUP/MDM_CMP", "GROUP/S_WHOLE")) {
                call("DELETE", MENU + "/" + entry, system, null);
            }
        }
        assertThat(unversioned()).isEqualTo(before);
    }

    private String unversioned() throws Exception {
        return done("GET", MENU, system, null).toString().replaceAll("\"version\":[^}]*", "");
    }

    private JsonNode arrange(String program, String fields) throws Exception {
        return done("PUT", MENU + "/PROGRAM/" + program, system, "{%s,\"version\":%s}".formatted(fields, entry(program).path("version")));
    }

    private void rowsRefused(int status, String code, String address, String token, String body, String... fields) throws Exception {
        var reply = call("POST", address, token, body);
        assertThat(reply.status()).as(reply.body().toString()).isEqualTo(status);
        assertThat(reply.body().path("code").asString()).isEqualTo(code);
        assertThat(reply.body().path("fields")).extracting(field -> field.path("name").asString() + " " + field.path("code").asString()).containsExactlyInAnyOrder(fields);
        assertThat(reply.body().path("fields")).allSatisfy(field -> assertThat(field.path("message").asString()).isNotBlank());
    }

    private List<String> menuNames(String token) throws Exception {
        var names = new ArrayList<String>();
        done("GET", "/api/context", token, null).path("programs").forEach(program -> names.add(program.path("name").asString()));
        return names;
    }

    private JsonNode entry(String code) throws Exception {
        for (JsonNode entry : done("GET", MENU, system, null)) {
            if (entry.path("code").asString().equals(code)) {
                return entry;
            }
        }
        return json.nullNode();
    }

    @Test
    void ac5AGroupOfTheStandardThatHoldsSomethingIsNotDeleted() throws Exception {
        var made = done("PUT", MENU + "/GROUP/S_FULL", system, "{\"parentCode\":\"MDM\",\"name\":\"Full\",\"names\":{\"vi\":\"Day\"},\"sortOrder\":1}");
        assertThat(made.path("own").asBoolean()).isTrue();
        assertThat(lastLog()).startsWith("CHANGE_MENU sysadmin - {").contains("S_FULL");
        arrange("MDM_CMP_PTN", "\"parentCode\":\"S_FULL\"");
        arrange("MDM_CMP_PTN", "\"name\":\"Firms\"");
        assertThat(entry("MDM_CMP_PTN").path("changed").toString()).isEqualTo("[\"parentCode\",\"name\"]");
        refused(409, "menuNotEmpty", "DELETE", MENU + "/GROUP/S_FULL", system, null);
        done("DELETE", MENU + "/PROGRAM/MDM_CMP_PTN", system, null);
        done("DELETE", MENU + "/GROUP/S_FULL", system, null);
        assertThat(lastLog()).startsWith("CHANGE_MENU").endsWith("} -");
        assertThat(entry("S_FULL").isNull()).isTrue();

        refused(400, "validation", "PUT", MENU + "/GROUP/X_NEW", system, "{\"parentCode\":\"MDM\",\"name\":\"x\",\"names\":{\"vi\":\"x\"},\"sortOrder\":1}");
        refused(409, "menuNeeded", "PUT", MENU + "/AREA/ADM", system, "{\"hidden\":true}");
        refused(409, "staleVersion", "PUT", MENU + "/GROUP/MDM_CMP", system, "{\"name\":\"x\",\"version\":3}");
        refused(404, "notFound", "DELETE", MENU + "/GROUP/S_NONE", system, null);
    }

    @Test
    void ac8ANewCompanyStartsWithTheRolesAsSetAndOthersKeepTheirs() throws Exception {
        assertThat(done("GET", ROLES, system, null).findValuesAsString("code")).containsExactly("OPERATOR", "ACCOUNTANT", "VIEWER");
        String path = ROLES + "/VIEWER/controls";
        var viewer = done("GET", path, system, null);
        assertThat(viewer.path("role").toString()).isEqualTo("{\"code\":\"VIEWER\",\"name\":\"Read only\"}");
        assertThat(given(viewer)).containsExactly("partner:read", "location:read");
        assertThat(viewer.path("controls").get(16).toString())
                .isEqualTo("{\"code\":\"partner:read\",\"name\":\"Open\",\"programCode\":\"MDM_CMP_PTN\",\"programName\":\"Trade partners\",\"given\":true,\"shared\":false}");
        int version = viewer.path("version").asInt();
        String acmeBefore = rights("acme");
        try {
            // Saving includes opening the screen, as in a company.
            var changed = done("PUT", path, system, "{\"controls\":[\"office:write\"],\"version\":%d}".formatted(version));
            assertThat(given(changed)).containsExactly("office:read", "office:write");
            assertThat(changed.path("version").asInt()).isEqualTo(version + 1);
            assertThat(lastLog()).startsWith("CHANGE_STARTING_ROLE sysadmin").contains("office:read, office:write");
            refused(409, "staleVersion", "PUT", path, system, "{\"controls\":[],\"version\":%d}".formatted(version));
            refused(400, "validation", "PUT", path, system, "{\"controls\":[\"no:such\"],\"version\":%d}".formatted(version + 1));
            refused(404, "notFound", "GET", ROLES + "/ADMIN/controls", system, null);

            // Without sample users, as in production.
            open("menubare", 9, null);
            assertThat(rights("menubare")).isEqualTo("office:read,office:write");
            assertThat(rights("acme")).isEqualTo(acmeBefore);
            // Set again after it was stopped: by now its roles are its own.
            done("PUT", path, system, "{\"controls\":[],\"version\":%d}".formatted(version + 1));
            done("POST", "/api/system/tenants/menubare/suspend", system, null);
            done("POST", "/api/system/tenants/menubare/activate", system, null);
            assertThat(rights("menubare")).isEqualTo("office:read,office:write");
        } finally {
            int now = done("GET", path, system, null).path("version").asInt();
            done("PUT", path, system, "{\"controls\":[\"partner:read\",\"location:read\"],\"version\":%d}".formatted(now));
        }
    }

    private String rights(String tenant) {
        return TenantContext.call(tenant, () -> jdbc.sql("select coalesce(string_agg(permission, ',' order by permission), '') from platform.role_permission where role_code = 'VIEWER'")
                .query(String.class).single());
    }

    /** The two databases of an installation that runs today, with what its administrators have stored. */
    @Test
    void anUpgradeKeepsPackagesRightsAndTheMenu() throws Exception {
        var sql = JdbcClient.create(database("upgrade_catalog"));
        flyway("upgrade_catalog", "catalog", "11");
        String who = "'someone', now(), 'someone', now()";
        sql.sql("insert into catalog.package (code, name, max_users, created_by, created_at, updated_by, updated_at) values ('OWN', 'Own', 5, " + who + ")").update();
        sql.sql("insert into catalog.package_program select p.id, g.id from catalog.package p, catalog.program g").update();
        sql.sql("insert into catalog.audit_log (action, created_by, created_at, updated_by, updated_at) values ('CREATE_PACKAGE', " + who + ")").update();
        flyway("upgrade_catalog", "catalog", "13");
        assertThat(sql.sql("select g.code || ' ' || g.name_en || ' ' || g.sold || ' ' || g.active from catalog.package_program p join catalog.program g on g.id = p.program_id").query(String.class).list())
                .containsExactly("MDM_CMP_PTN Trade partners true true");
        assertThat(sql.sql("select count(*) from catalog.program where not sold and active").query(Integer.class).single()).isEqualTo(7);

        sql = JdbcClient.create(database("upgrade_menu"));
        flyway("upgrade_menu", "platform", "14");
        sql.sql("insert into platform.role (code, name) values ('CLERK', 'Own role')").update();
        sql.sql("insert into platform.role_permission values ('CLERK', 'role:read')").update();
        String all = "select string_agg(role_code || permission, ',' order by role_code, permission) from platform.role_permission";
        String menu = "select string_agg(code || name_en || sort_order || coalesce(path, ''), ',' order by code) from platform.program where code not like 'ADM\\_MNU\\_%'";
        String rights = sql.sql(all).query(String.class).single();
        String programs = sql.sql(menu).query(String.class).single();
        flyway("upgrade_menu", "platform", "15");
        assertThat(sql.sql(all).query(String.class).single()).isEqualTo(rights);
        assertThat(sql.sql(menu).query(String.class).single()).isEqualTo(programs);
        assertThat(sql.sql("select code || ' ' || path || ' ' || permission from platform.program where code like 'ADM\\_MNU\\_%' and path is not null order by code").query(String.class).list())
                .containsExactly("ADM_MNU_MST /menu menu:read", "ADM_MNU_PGM /programs menu:read", "ADM_MNU_ROL /menu-roles role:read");
    }

    @Test
    void ac27AnUpgradeKeepsWhatIsShown() throws Exception {
        var sql = JdbcClient.create(database("shown_catalog"));
        flyway("shown_catalog", "catalog", "20");
        sql.sql("insert into catalog.program (code, name, own, sort_order, created_by, created_at, updated_by, updated_at) values ('MDM_CMP_ZZZ', 'Added', true, 90, 'a', now(), 'a', now())").update();
        sql.sql("insert into catalog.menu_setting (kind, code, name, hidden, created_by, created_at, updated_by, updated_at) values "
                + "('PROGRAM', 'MDM_CMP_PTN', 'Firms', null, 'a', now(), 'a', now()), ('PROGRAM', 'ADM_LOG_ACT', null, true, 'a', now(), 'a', now())").update();
        flyway("shown_catalog", "catalog", "21");
        assertThat(sql.sql("select code || ' ' || coalesce(name, '-') || ' ' || hidden from catalog.menu_setting order by code").query(String.class).list())
                .containsExactly("ADM_LOG_ACT - true", "ADM_SYS_OPT - false", "MDM_CMP_PTN Firms false", "MDM_CMP_ZZZ - false", "MDM_LOC_LCN - false");
    }

    /** The names of the two languages, in the columns of before, are all kept. */
    @Test
    void ac10AnUpgradeKeepsTheNames() throws Exception {
        for (var one : List.of(List.of("names_catalog", "catalog", "15", "16"), List.of("names_menu", "platform", "17", "18"))) {
            var sql = JdbcClient.create(database(one.get(0)));
            String schema = one.get(1);
            flyway(one.get(0), schema, one.get(2));
            sql.sql("insert into " + schema + ".menu_setting (kind, code, name_en, name_vi, created_by, created_at, updated_by, updated_at) values "
                    + "('GROUP', 'BOTH', 'Both', 'Hai', 'a', now(), 'a', now()), ('GROUP', 'ONE', 'One', null, 'a', now(), 'a', now())").update();
            String before = sql.sql("select string_agg(code || '|' || name_en || '|' || name_vi, ',' order by code) from " + schema + ".program").query(String.class).single();
            flyway(one.get(0), schema, one.get(3));
            assertThat(sql.sql("select string_agg(code || '|' || name || '|' || (names ->> 'vi'), ',' order by code) from " + schema + ".program").query(String.class).single()).isEqualTo(before);
            assertThat(sql.sql("select code || ' ' || name || ' ' || coalesce(names::text, '-') from " + schema + ".menu_setting order by code").query(String.class).list())
                    .containsExactly("BOTH Both {\"vi\": \"Hai\"}", "ONE One -");
        }
    }

    private final Map<String, DataSource> made = new HashMap<>();

    private DataSource database(String name) throws Exception {
        var at = TestDatabases.empty(name);
        made.put(name, new DriverManagerDataSource("jdbc:postgresql://" + at.host() + ":" + at.port() + "/" + name, name, at.password()));
        return made.get(name);
    }

    private void flyway(String name, String schema, String version) {
        Flyway.configure().dataSource(made.get(name)).schemas(schema).locations("classpath:db/migration/" + schema).target(version).load().migrate();
    }
}
