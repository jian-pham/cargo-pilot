package cargopilot.backend.catalog;

import static org.assertj.core.api.Assertions.assertThat;

import cargopilot.backend.RunningApplication;
import cargopilot.backend.catalog.application.dto.tenant.DatabaseConnection;
import java.net.ServerSocket;
import java.net.URI;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.file.Files;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import tools.jackson.databind.JsonNode;

/** The calls of system administrators, over HTTP. AC numbers: tenants-and-subscriptions.md. */
class SystemCallsTest extends RunningApplication {
    private static final String ADDRESS = "/api/system";
    private static final DatabaseConnection NOWHERE = new DatabaseConnection("db.example", 5432, "x", "x", "x", 3);

    private String system;

    @BeforeEach
    void signIn() throws Exception {
        system = systemToken("sysadmin");
    }

    private Reply system(String method, String path, String body) throws Exception {
        return call(method, ADDRESS + path, system, body);
    }

    private JsonNode ok(int status, String method, String path, String body) throws Exception {
        var reply = system(method, path, body);
        assertThat(reply.status()).as(method + " " + path + " " + reply.body()).isEqualTo(status);
        return reply.body().path("data");
    }

    private void refused(int status, String code, String method, String path, String body) throws Exception {
        var reply = system(method, path, body);
        assertThat(reply.status()).as(method + " " + path + " " + reply.body()).isEqualTo(status);
        assertThat(reply.body().path("code").asString()).isEqualTo(code);
    }

    private static String connection(DatabaseConnection c) {
        return "{\"host\":\"%s\",\"port\":%d,\"databaseName\":\"%s\",\"username\":\"%s\",\"password\":\"%s\",\"poolSize\":%d}"
                .formatted(c.host(), c.port(), c.databaseName(), c.username(), c.password(), c.poolSize());
    }

    private static DatabaseConnection nowhere(String name) {
        return new DatabaseConnection(NOWHERE.host(), NOWHERE.port(), name, name, "never-used", 3);
    }

    private static String tenant(String code, String customer, String country, String currency, String zone, DatabaseConnection connection, String startsOn) {
        return """
                {"code":"%s","name":"%s inc","customerCode":"%s","country":"%s","currency":"%s","timeZone":"%s","language":"en","connection":%s,
                 "packageCode":"BASIC","startsOn":"%s","endsOn":null}""".formatted(code, code, customer, country, currency, zone, connection(connection), startsOn);
    }

    private static String mexican(String code, String customer, DatabaseConnection connection) {
        return tenant(code, customer, "MX", "MXN", "America/Mexico_City", connection, "2026-01-01");
    }

    private JsonNode customer(String code) throws Exception {
        return ok(201, "POST", "/customers", "{\"code\":\"" + code + "\",\"name\":\"" + code + " group\",\"contact\":null}");
    }

    private void open(String code, String customer) throws Exception {
        ok(201, "POST", "/tenants", mexican(code, customer, TestDatabases.empty(code.replace('-', '_'))));
        assertThat(ok(200, "POST", "/tenants/" + code + "/activate", null).path("state").asString()).isEqualTo("ACTIVE");
    }

    private static String firstOffice(String database) throws Exception {
        try (var connection = TestDatabases.connect(database, DB.getUsername(), DB.getPassword());
                var row = connection.createStatement().executeQuery("select string_agg(time_zone, ', ') from platform.office where code = 'MAIN'")) {
            row.next();
            return row.getString(1);
        }
    }

    private int partners(String token) throws Exception {
        return call("GET", "/api/partners", token, null).status();
    }

    @Test
    void anAdministratorChoosesTheirOwnKeysAndNobodyElses() throws Exception {
        ok(201, "POST", "/administrators", "{\"loginId\":\"key-zoe\",\"displayName\":\"Zoe\"}");
        String zoe = systemToken("key-zoe");
        int version = ok(200, "GET", "/administrators?q=sysadmin", null).get(0).path("version").asInt();
        ok(204, "PUT", "/shortcuts", "{\"shortcuts\":{\"list.new\":\"alt+a\",\"form.save\":null}}");
        var keys = ok(200, "GET", "/context", null).path("shortcuts");
        assertThat(keys.path("list.new").asString()).isEqualTo("alt+a");
        assertThat(keys.has("form.save") && keys.path("form.save").isNull()).isTrue();
        assertThat(call("GET", ADDRESS + "/context", zoe, null).body().path("data").path("shortcuts").toString()).isEqualTo("{}");
        // Whoever has the account open to change it is not told that somebody else did.
        assertThat(ok(200, "GET", "/administrators?q=sysadmin", null).get(0).path("version").asInt()).isEqualTo(version);

        refused(400, "validation", "PUT", "/shortcuts", "{\"shortcuts\":{\"list.new\":\"alt+a b\"}}");
        refused(400, "validation", "PUT", "/shortcuts", "{}");
        ok(204, "PUT", "/shortcuts", "{\"shortcuts\":{}}");
        assertThat(ok(200, "GET", "/context", null).path("shortcuts").toString()).isEqualTo("{}");
    }

    @Test
    void anAdministratorSwitchesAnimationsOffForThemselves() throws Exception {
        ok(201, "POST", "/administrators", "{\"loginId\":\"still-zoe\",\"displayName\":\"Zoe\"}");
        String zoe = systemToken("still-zoe");
        assertThat(ok(200, "GET", "/context", null).path("animations").asBoolean()).isTrue();
        // Beside the keys, which stay.
        ok(204, "PUT", "/shortcuts", "{\"shortcuts\":{\"list.new\":\"alt+a\"}}");
        ok(204, "PUT", "/animations", "{\"animations\":false}");
        var mine = ok(200, "GET", "/context", null);
        assertThat(mine.path("animations").asBoolean(true)).isFalse();
        assertThat(mine.path("shortcuts").path("list.new").asString()).isEqualTo("alt+a");
        assertThat(call("GET", ADDRESS + "/context", zoe, null).body().path("data").path("animations").asBoolean()).isTrue();

        refused(400, "validation", "PUT", "/animations", "{}");
        ok(204, "PUT", "/animations", "{\"animations\":true}");
        ok(204, "PUT", "/shortcuts", "{\"shortcuts\":{}}");
        assertThat(ok(200, "GET", "/context", null).path("animations").asBoolean()).isTrue();
    }

    @Test
    void aTableOfCustomersIsSavedAsAWhole() throws Exception {
        long first = customer("WHOLE-1").path("id").asLong();
        long second = customer("WHOLE-2").path("id").asLong();
        String row = "{\"id\":%d,\"name\":\"%s\",\"contact\":null,\"version\":%d}";
        String added = "{\"code\":\"%s\",\"name\":\"New\",\"contact\":\"\"}";
        String body = "{\"added\":[%s],\"changed\":[%s]}";

        var saved = ok(200, "POST", "/customers/changes", body.formatted(added.formatted("WHOLE-3"), row.formatted(second, "Two", 0) + "," + row.formatted(first, " One ", 0)));
        assertThat(saved).extracting(one -> one.path("code").asString()).containsExactly("WHOLE-3", "WHOLE-2", "WHOLE-1");
        assertThat(saved.get(0).path("contact").isNull()).isTrue();
        assertThat(saved.get(2).path("name").asString()).isEqualTo("One");
        assertThat(saved.get(2).path("version").asInt()).isEqualTo(1);
        assertThat(ok(200, "GET", "/customers?q=WHOLE-", null)).hasSize(3);
        assertThat(ok(200, "GET", "/log?size=3", null)).extracting(entry -> entry.path("action").asString()).containsExactly("CHANGE_CUSTOMER", "CHANGE_CUSTOMER", "CREATE_CUSTOMER");

        // The first row alone would be fine. Each wrong one is named, also a code that is twice in the table.
        String before = ok(200, "GET", "/customers?q=WHOLE-", null).toString();
        rowsRefused(400, "validation", body.formatted(added.formatted("WHOLE-4") + "," + added.formatted("WHOLE-1") + "," + added.formatted("WHOLE-4"), row.formatted(first, "Lost", 1)),
                "added[1].code inUse", "added[2].code inUse");
        rowsRefused(409, "staleVersion", body.formatted(added.formatted("WHOLE-4"), row.formatted(first, "Lost", 1) + "," + row.formatted(second, "Lost", 0)), "changed[1].version staleVersion");
        rowsRefused(400, "validation", body.formatted("", row.formatted(first, "", 1)), "changed[0].name NotBlank");
        rowsRefused(400, "validation", body.formatted("", row.formatted(first, "a", 1) + "," + row.formatted(first, "b", 1) + "," + row.formatted(999999, "c", 0)),
                "changed[1].id invalid", "changed[2].id invalid");
        assertThat(ok(200, "GET", "/customers?q=WHOLE-", null).toString()).isEqualTo(before);
        refused(400, "validation", "POST", "/customers/changes", "{\"added\":[]}");
        assertThat(ok(200, "POST", "/customers/changes", body.formatted("", ""))).isEmpty();
    }

    @Test
    void aTableOfPackagesIsSavedAsAWhole() throws Exception {
        String added = "{\"code\":\"%s\",\"name\":\"New\",\"maxUsers\":%d,\"programs\":[%s]}";
        String row = "{\"id\":%d,\"name\":\"%s\",\"maxUsers\":%d,\"programs\":[%s],\"version\":%d}";
        String body = "{\"added\":[%s],\"changed\":[%s]}";
        String partners = "\"MDM_CMP_PTN\"";
        var made = ok(200, "POST", "/packages/changes", body.formatted(added.formatted("TABLE-1", 1, partners) + "," + added.formatted("TABLE-2", 2, ""), ""));
        long first = made.get(0).path("id").asLong();
        long second = made.get(1).path("id").asLong();

        customer("TABLED");
        ok(201, "POST", "/tenants", mexican("tabled", "TABLED", nowhere("tabled")).replace("BASIC", "TABLE-1"));
        // Only the programs of the second differ: that is a change of it as well.
        var saved = ok(200, "POST", "/packages/changes",
                body.formatted(added.formatted("TABLE-3", 3, ""), row.formatted(second, "New", 2, partners, 0) + "," + row.formatted(first, " One ", 9, "", 0)));
        assertThat(saved).extracting(one -> one.path("code").asString()).containsExactly("TABLE-3", "TABLE-2", "TABLE-1");
        assertThat(saved.get(1).path("programs").toString()).isEqualTo("[" + partners + "]");
        assertThat(saved.get(1).path("version").asInt()).isEqualTo(1);
        assertThat(saved.get(2).path("name").asString()).isEqualTo("One");
        assertThat(saved.get(2).path("maxUsers").asInt()).isEqualTo(9);
        assertThat(saved.get(2).path("programs")).isEmpty();
        assertThat(saved.get(2).path("tenants").asInt()).isEqualTo(1);
        assertThat(ok(200, "GET", "/log?size=3", null)).extracting(entry -> entry.path("action").asString())
                .containsExactly("CHANGE_PACKAGE", "CHANGE_PACKAGE", "CREATE_PACKAGE");

        String before = ok(200, "GET", "/packages?q=TABLE-", null).toString();
        rowsRefused("/packages/changes", 400, "validation",
                body.formatted(added.formatted("TABLE-4", 1, "") + "," + added.formatted("TABLE-1", 1, "") + "," + added.formatted("TABLE-4", 1, "\"NOPE\""),
                        row.formatted(first, "Lost", 1, "\"ADM_ORG_USR\"", 1) + "," + row.formatted(999999, "x", 1, "", 0)),
                "added[1].code inUse", "added[2].code inUse", "added[2].programs invalid", "changed[0].programs invalid", "changed[1].id invalid");
        rowsRefused("/packages/changes", 409, "staleVersion",
                body.formatted(added.formatted("TABLE-4", 1, ""), row.formatted(first, "Lost", 1, "", 1) + "," + row.formatted(second, "Lost", 1, "", 0)),
                "changed[1].version staleVersion");
        rowsRefused("/packages/changes", 400, "validation", body.formatted("", row.formatted(first, "", 0, "", 1)), "changed[0].name NotBlank", "changed[0].maxUsers Min");
        assertThat(ok(200, "GET", "/packages?q=TABLE-", null).toString()).isEqualTo(before);
        assertThat(ok(200, "POST", "/packages/changes", body.formatted("", ""))).isEmpty();
    }

    private void rowsRefused(int status, String code, String body, String... fields) throws Exception {
        rowsRefused("/customers/changes", status, code, body, fields);
    }

    private void rowsRefused(String path, int status, String code, String body, String... fields) throws Exception {
        var reply = system("POST", path, body).body();
        assertThat(reply.path("status").asInt()).as(reply.toString()).isEqualTo(status);
        assertThat(reply.path("code").asString()).isEqualTo(code);
        assertThat(reply.path("fields")).extracting(field -> field.path("name").asString() + " " + field.path("code").asString()).containsExactlyInAnyOrder(fields);
        assertThat(reply.path("fields")).allSatisfy(field -> assertThat(field.path("message").asString()).isNotBlank());
    }

    @Test
    void customersAreAddedFoundAndChanged() throws Exception {
        var made = ok(201, "POST", "/customers", "{\"code\":\"NORTHWIND\",\"name\":\" Northwind Logistics \",\"contact\":\"pat@northwind.example\"}");
        assertThat(made.propertyNames()).containsExactlyInAnyOrder("id", "code", "name", "contact", "state", "tenants", "version");
        assertThat(made.path("name").asString()).isEqualTo("Northwind Logistics");
        assertThat(made.path("state").asString()).isEqualTo("ACTIVE");
        String path = "/customers/" + made.path("id").asLong();

        refused(409, "conflict", "POST", "/customers", "{\"code\":\"NORTHWIND\",\"name\":\"Other\"}");
        refused(400, "validation", "POST", "/customers", "{\"code\":\"small letters\",\"name\":\"Other\"}");
        refused(404, "notFound", "GET", "/customers/999999", null);

        ok(201, "POST", "/tenants", mexican("northwind-mx", "NORTHWIND", nowhere("northwind")));
        var changed = ok(200, "PUT", path, "{\"name\":\"Northwind\",\"contact\":\"\",\"version\":0}");
        assertThat(changed.path("version").asInt()).isEqualTo(1);
        assertThat(changed.path("contact").isNull()).isTrue();
        assertThat(changed.path("tenants").asInt()).isEqualTo(1);
        refused(409, "staleVersion", "PUT", path, "{\"name\":\"Late\",\"contact\":null,\"version\":0}");

        var page = system("GET", "/customers?q=rthwin&size=10", null).body();
        assertThat(page.path("meta").path("total").asInt()).isEqualTo(1);
        assertThat(page.path("data").get(0)).isEqualTo(changed);
        assertThat(ok(200, "GET", path, null)).isEqualTo(changed);
    }

    @Test
    void packagesListTheirProgramsAndCountTheirTenants() throws Exception {
        assertThat(ok(200, "GET", "/programs", null).toString()).contains("{\"code\":\"MDM_CMP_PTN\",\"alias\":null,\"name\":\"Trade partners\"");
        var made = ok(201, "POST", "/packages", "{\"code\":\"STARTER\",\"name\":\"Starter\",\"maxUsers\":3,\"programs\":[\"MDM_CMP_PTN\"]}");
        assertThat(made.propertyNames()).containsExactlyInAnyOrder("id", "code", "name", "maxUsers", "programs", "tenants", "version");
        assertThat(made.path("programs").toString()).isEqualTo("[\"MDM_CMP_PTN\"]");
        String path = "/packages/" + made.path("id").asLong();

        refused(409, "conflict", "POST", "/packages", "{\"code\":\"STARTER\",\"name\":\"x\",\"maxUsers\":3,\"programs\":[]}");
        var unknown = system("POST", "/packages", "{\"code\":\"ODD\",\"name\":\"x\",\"maxUsers\":0,\"programs\":[]}");
        assertThat(unknown.body().path("fields").get(0).path("name").asString()).isEqualTo("maxUsers");
        unknown = system("POST", "/packages", "{\"code\":\"ODD\",\"name\":\"x\",\"maxUsers\":1,\"programs\":[\"NOPE\"]}");
        assertThat(unknown.status()).isEqualTo(400);
        assertThat(unknown.body().path("fields").get(0).path("name").asString()).isEqualTo("programs");

        // Every company has the screens of its own administration, so no package can have them.
        refused(400, "validation", "POST", "/packages", "{\"code\":\"ODD\",\"name\":\"x\",\"maxUsers\":1,\"programs\":[\"ADM_ORG_USR\"]}");

        customer("COUNTED");
        ok(201, "POST", "/tenants", mexican("counted", "COUNTED", nowhere("counted")));
        ok(201, "POST", "/tenants/counted/subscriptions", "{\"packageCode\":\"STARTER\",\"startsOn\":\"2026-02-01\",\"endsOn\":null}");
        var changed = ok(200, "PUT", path, "{\"name\":\"Starter\",\"maxUsers\":4,\"programs\":[],\"version\":0}");
        assertThat(changed.path("programs")).isEmpty();
        assertThat(changed.path("maxUsers").asInt()).isEqualTo(4);
        assertThat(changed.path("tenants").asInt()).isEqualTo(1);
        // Only the programs differ: that is a change of the package as well.
        changed = ok(200, "PUT", path, "{\"name\":\"Starter\",\"maxUsers\":4,\"programs\":[\"MDM_CMP_PTN\"],\"version\":1}");
        assertThat(changed.path("version").asInt()).isEqualTo(2);
        refused(409, "staleVersion", "PUT", path, "{\"name\":\"Late\",\"maxUsers\":4,\"programs\":[],\"version\":1}");
        assertThat(ok(200, "GET", "/packages?q=start", null).get(0)).isEqualTo(changed);
    }

    /** AC-1 */
    @Test
    void aCustomersTwoCompaniesHaveTheirOwnDatabaseAndCurrency() throws Exception {
        customer("TWOFOLD");
        ok(201, "POST", "/tenants", tenant("twofold-ca", "TWOFOLD", "CA", "CAD", "America/Toronto", TestDatabases.empty("twofold_ca"), "2026-01-01"));
        var made = ok(201, "POST", "/tenants", tenant("twofold-mx", "TWOFOLD", "MX", "MXN", "America/Mexico_City", TestDatabases.empty("twofold_mx"), "2026-01-01"));
        assertThat(made.path("state").asString()).isEqualTo("PREPARING");
        for (String code : new String[] {"twofold-ca", "twofold-mx"}) {
            assertThat(ok(200, "POST", "/tenants/" + code + "/activate", null).path("state").asString()).isEqualTo("ACTIVE");
        }
        var canada = ok(200, "GET", "/tenants/twofold-ca", null);
        assertThat(canada.propertyNames()).containsExactlyInAnyOrder("code", "name", "customerCode", "customerName", "country", "currency", "timeZone",
                "language", "state", "stateReason", "connection", "subscriptions", "version");
        assertThat(canada.path("currency").asString()).isEqualTo("CAD");
        assertThat(canada.path("connection").path("databaseName").asString()).isEqualTo("twofold_ca");

        assertThat(firstOffice("twofold_ca")).isEqualTo("America/Toronto");
        assertThat(firstOffice("twofold_mx")).isEqualTo("America/Mexico_City");

        String token = token("twofold-ca", "admin");
        assertThat(call("POST", "/api/partners", token, "{\"code\":\"ONLYCA\",\"name\":\"x\",\"active\":true,\"version\":0}").status()).isEqualTo(201);
        assertThat(call("GET", "/api/partners?q=ONLYCA", token("twofold-mx", "admin"), null).body().path("meta").path("total").asInt()).isZero();

        var rows = system("GET", "/tenants?customer=TWOFOLD&state=ACTIVE&size=1", null).body();
        assertThat(rows.path("meta").path("total").asInt()).isEqualTo(2);
        assertThat(rows.path("data").toString()).isEqualTo("[{\"code\":\"twofold-ca\",\"name\":\"twofold-ca inc\",\"customerName\":\"TWOFOLD group\","
                + "\"country\":\"CA\",\"packageName\":\"Basic\",\"endsOn\":null,\"state\":\"ACTIVE\"}]");
        assertThat(ok(200, "GET", "/tenants?customer=TWOFOLD&state=SUSPENDED", null)).isEmpty();
        assertThat(ok(200, "GET", "/tenants?q=twofold&customer=&state=", null)).hasSize(2);
        refused(400, "validation", "GET", "/tenants?state=ASLEEP", null);
    }

    @Test
    void aTenantIsCheckedFieldByFieldAndKeepsItsCode() throws Exception {
        customer("STRICT");
        var wrong = system("POST", "/tenants", mexican("strict", "STRICT", new DatabaseConnection("db.example/x?a=b", 5432, "x", "x", "x", 3)));
        assertThat(wrong.status()).isEqualTo(400);
        assertThat(wrong.body().path("fields").get(0).path("name").asString()).isEqualTo("connection.host");
        for (String[] change : new String[][] {{"STRICT", "NOBODY", "customerCode"}, {"BASIC", "NONE", "packageCode"}, {"MXN", "XQQ", "currency"},
            {"\"code\":\"strict\"", "\"code\":\"new\"", "code"}, {"America/Mexico_City", "-5", "timeZone"}, {"America/Mexico_City", "Etc/GMT+5", "timeZone"},
            {"\"endsOn\":null", "\"endsOn\":\"2025-12-31\"", "endsOn"}}) {
            var reply = system("POST", "/tenants", mexican("strict", "STRICT", nowhere("strict")).replace(change[0], change[1]));
            assertThat(reply.status()).as(change[2]).isEqualTo(400);
            assertThat(reply.body().path("fields").get(0).path("name").asString()).isEqualTo(change[2]);
        }
        refused(404, "notFound", "GET", "/tenants/strict", null);

        ok(201, "POST", "/tenants", tenant("strict", "STRICT", "VN", "VND", "Asia/Ho_Chi_Minh", nowhere("strict"), "2026-01-01"));
        refused(409, "conflict", "POST", "/tenants", mexican("strict", "STRICT", nowhere("strict_two")));
        refused(409, "conflict", "POST", "/tenants", mexican("strict-two", "STRICT", nowhere("strict")));
        var changed = ok(200, "PUT", "/tenants/strict", "{\"name\":\"Renamed\",\"language\":\"vi\",\"code\":\"other\",\"version\":0}");
        assertThat(changed.path("name").asString()).isEqualTo("Renamed");
        assertThat(changed.path("code").asString()).isEqualTo("strict");
        assertThat(changed.path("version").asInt()).isEqualTo(1);
        refused(409, "staleVersion", "PUT", "/tenants/strict", "{\"name\":\"Late\",\"language\":\"vi\",\"version\":0}");
        refused(404, "notFound", "PUT", "/tenants/nobody", "{\"name\":\"x\",\"language\":\"vi\",\"version\":0}");
        refused(409, "tenantState", "POST", "/tenants/strict/suspend", null);
    }

    /** AC-4 */
    @Test
    void aSuspendedTenantIsRefusedAtOnce() throws Exception {
        customer("PAUSED");
        open("paused", "PAUSED");
        String token = token("paused", "admin");
        assertThat(partners(token)).isEqualTo(200);
        assertThat(ok(200, "POST", "/tenants/paused/suspend", null).path("state").asString()).isEqualTo("SUSPENDED");
        for (String path : new String[] {"/api/partners", "/api/context"}) {
            assertThat(call("GET", path, token, null).status()).isEqualTo(401);
        }
        ok(200, "POST", "/tenants/paused/activate", null);
        refused(409, "tenantState", "POST", "/tenants/paused/activate", null);
        assertThat(partners(token)).isEqualTo(200);
    }

    /** AC-4 and rule 6 */
    @Test
    void suspendingACustomerSuspendsItsActiveCompaniesAndActivatingWakesNone() throws Exception {
        String path = "/customers/" + customer("GROUPED").path("id").asLong();
        open("grouped-a", "GROUPED");
        ok(201, "POST", "/tenants", mexican("grouped-new", "GROUPED", nowhere("grouped_new")));
        String token = token("grouped-a", "admin");
        String acme = token("acme", "admin");
        assertThat(partners(token)).isEqualTo(200);

        assertThat(ok(200, "POST", path + "/suspend", null).path("state").asString()).isEqualTo("SUSPENDED");
        assertThat(partners(token)).isEqualTo(401);
        assertThat(partners(acme)).isEqualTo(200);
        assertThat(ok(200, "GET", "/tenants/grouped-a", null).path("state").asString()).isEqualTo("SUSPENDED");
        assertThat(ok(200, "GET", "/tenants/grouped-new", null).path("state").asString()).isEqualTo("PREPARING");
        refused(409, "customerState", "POST", path + "/suspend", null);
        var suspended = ok(200, "GET", "/tenants/grouped-a", null);
        var lines = ok(200, "GET", "/log?tenant=grouped-a", null);
        refused(409, "customerState", "POST", "/tenants/grouped-a/activate", null);
        assertThat(ok(200, "GET", "/tenants/grouped-a", null)).as("the refusal changed nothing").isEqualTo(suspended);
        assertThat(ok(200, "GET", "/log?tenant=grouped-a", null)).isEqualTo(lines);
        // One that was never opened: its database stays untouched, as this address does not exist.
        refused(409, "customerState", "POST", "/tenants/grouped-new/activate", null);
        assertThat(ok(200, "GET", "/tenants/grouped-new", null).path("stateReason").isNull()).isTrue();
        refused(409, "customerState", "POST", "/tenants", mexican("grouped-more", "GROUPED", nowhere("grouped_more")));

        assertThat(ok(200, "POST", path + "/activate", null).path("state").asString()).isEqualTo("ACTIVE");
        assertThat(partners(token)).isEqualTo(401);
        refused(409, "customerState", "POST", path + "/activate", null);
        ok(200, "POST", "/tenants/grouped-a/activate", null);
        assertThat(partners(token)).isEqualTo(200);
        var actions = ok(200, "GET", "/log?tenant=grouped-a", null).findValuesAsString("action");
        assertThat(actions).containsExactly("ACTIVATE", "SUSPEND", "ACTIVATE", "REGISTER");
    }

    @Test
    void aNewSubscriptionClosesOnlyAnOpenEndedOneThatBeganEarlier() throws Exception {
        customer("PERIODS");
        ok(201, "POST", "/tenants", mexican("periods", "PERIODS", nowhere("periods")));
        String path = "/tenants/periods/subscriptions";
        for (String start : new String[] {"2026-01-01", "2025-06-01"}) {
            refused(409, "subscriptionOverlap", "POST", path, "{\"packageCode\":\"PROFESSIONAL\",\"startsOn\":\"" + start + "\",\"endsOn\":null}");
        }
        // One that ends before the open-ended one begins closes nothing.
        ok(201, "POST", path, "{\"packageCode\":\"BASIC\",\"startsOn\":\"2025-01-01\",\"endsOn\":\"2025-12-31\"}");
        var closed = ok(201, "POST", path, "{\"packageCode\":\"PROFESSIONAL\",\"startsOn\":\"2027-01-01\",\"endsOn\":\"2027-12-31\"}").path("subscriptions");
        assertThat(closed.findValuesAsString("startsOn")).containsExactly("2027-01-01", "2026-01-01", "2025-01-01");
        assertThat(closed.get(1).path("endsOn").asString()).isEqualTo("2026-12-31");
        assertThat(closed.get(0).propertyNames()).containsExactlyInAnyOrder("id", "packageCode", "packageName", "startsOn", "endsOn");
        refused(409, "subscriptionOverlap", "POST", path, "{\"packageCode\":\"BASIC\",\"startsOn\":\"2027-12-31\",\"endsOn\":null}");
        refused(400, "validation", "POST", path, "{\"packageCode\":\"BASIC\",\"startsOn\":\"2028-01-02\",\"endsOn\":\"2028-01-01\"}");
        refused(404, "notFound", "POST", "/tenants/nobody/subscriptions", "{\"packageCode\":\"BASIC\",\"startsOn\":\"2028-01-02\",\"endsOn\":null}");
        assertThat(ok(200, "GET", "/log?tenant=periods", null).get(0).path("before").toString())
                .isEqualTo("{\"packageCode\":\"BASIC\",\"startsOn\":\"2026-01-01\",\"endsOn\":null}");
    }

    /** These two clocks are 25 hours apart, so they never show the same date. */
    @Test
    void inForceTodayFollowsTheClockOfTheTenant() throws Exception {
        customer("CLOCKS");
        String today = LocalDate.now(ZoneId.of("Pacific/Kiritimati")).toString();
        ok(201, "POST", "/tenants", tenant("clocks-east", "CLOCKS", "KI", "AUD", "Pacific/Kiritimati", nowhere("clocks_east"), today));
        ok(201, "POST", "/tenants", tenant("clocks-west", "CLOCKS", "AS", "USD", "Pacific/Pago_Pago", nowhere("clocks_west"), today));
        var rows = ok(200, "GET", "/tenants?customer=CLOCKS", null);
        assertThat(rows.get(0).path("packageName").asString()).isEqualTo("Basic");
        assertThat(rows.get(1).path("packageName").isNull()).isTrue();
    }

    /** AC-7 */
    @Test
    void aDatabaseThatCannotBeOpenedLeavesTheTenantInPreparationWithTheReason() throws Exception {
        customer("BROKEN");
        var good = TestDatabases.empty("broken");
        var wrong = new DatabaseConnection(good.host(), good.port(), "broken", "broken", "wrong", 3);
        ok(201, "POST", "/tenants", mexican("broken", "BROKEN", wrong));
        var failed = ok(200, "POST", "/tenants/broken/activate", null);
        assertThat(failed.path("state").asString()).isEqualTo("PREPARING");
        assertThat(failed.path("stateReason").asString()).isEqualTo("The server refused the user or the password.");
        var vietnamese = HttpRequest.newBuilder(URI.create("http://localhost:" + port + ADDRESS + "/tenants/broken"))
                .header("Authorization", "Bearer " + system).header("Accept-Language", "vi").build();
        assertThat(http.send(vietnamese, HttpResponse.BodyHandlers.ofString()).body()).contains("Máy chủ từ chối tên người dùng hoặc mật khẩu.");

        ok(200, "PUT", "/tenants/broken/connection", connection(good));
        var works = ok(200, "POST", "/tenants/broken/activate", null);
        assertThat(works.path("state").asString()).isEqualTo("ACTIVE");
        assertThat(works.path("stateReason").isNull()).isTrue();
        // Now that it is served, a connection that does not work is refused and the old one stays.
        refused(409, "connectionFailed", "PUT", "/tenants/broken/connection", connection(wrong));
        assertThat(partners(token("broken", "admin"))).isEqualTo(200);
    }

    @Test
    void aConnectionTestSaysOneOfAFewReasonsAndIsLogged() throws Exception {
        var good = TestDatabases.empty("probed");
        TestDatabases.server("create role probed_guest login password 'guest'", "grant connect on database probed to probed_guest");
        int closed;
        try (var free = new ServerSocket(0)) {
            closed = free.getLocalPort();
        }
        ok(204, "POST", "/tenants/connection-test", connection(good));
        var answers = new ArrayList<String>();
        for (var wrong : List.of(
                new DatabaseConnection("localhost", closed, "probed", "probed", good.password(), 3),
                new DatabaseConnection(good.host(), good.port(), "probed", "probed", "wrong", 3),
                new DatabaseConnection(good.host(), good.port(), "missing", "probed", good.password(), 3),
                new DatabaseConnection(good.host(), good.port(), "probed", "probed_guest", "guest", 3),
                new DatabaseConnection(good.host(), good.port(), "cargopilot_acme", "probed", good.password(), 3))) {
            var reply = system("POST", "/tenants/connection-test", connection(wrong));
            assertThat(reply.status()).isEqualTo(409);
            assertThat(reply.body().path("code").asString()).isEqualTo("connectionFailed");
            assertThat(reply.body().path("message").asString()).startsWith("The database cannot be used. ").doesNotContain("FATAL");
            answers.add(reply.body().path("detail").asString());
        }
        assertThat(answers).containsExactly("NOT_REACHABLE", "SIGN_IN_REFUSED", "DATABASE_MISSING", "NO_RIGHT_TO_CREATE", "NO_RIGHT_TO_CREATE");
        var lines = ok(200, "GET", "/log?q=probed&size=6", null);
        assertThat(lines.findValuesAsString("result")).containsExactly("NO_RIGHT_TO_CREATE", "NO_RIGHT_TO_CREATE", "DATABASE_MISSING", "SIGN_IN_REFUSED", "NOT_REACHABLE", "OK");
        assertThat(lines.findValuesAsString("action")).containsOnly("TEST_CONNECTION");
    }

    /** Rule 7 */
    @Test
    void theLogSaysWhoWhenBeforeAndAfter() throws Exception {
        String path = "/customers/" + customer("LOGGED").path("id").asLong();
        system = systemToken("second");
        ok(200, "PUT", path, "{\"name\":\"New name\",\"contact\":null,\"version\":0}");
        var line = ok(200, "GET", "/log?q=LOGGED", null).get(0);
        assertThat(line.propertyNames()).containsExactlyInAnyOrder("id", "at", "by", "action", "tenantCode", "before", "after");
        assertThat(line.path("by").asString()).isEqualTo("second");
        assertThat(line.path("action").asString()).isEqualTo("CHANGE_CUSTOMER");
        assertThat(line.path("tenantCode").isNull()).isTrue();
        assertThat(line.path("before").path("name").asString()).isEqualTo("LOGGED group");
        assertThat(line.path("after").path("name").asString()).isEqualTo("New name");
        assertThat(line.path("at").path("epoch").asLong()).isBetween(System.currentTimeMillis() - 60_000, System.currentTimeMillis());
        assertThat(line.path("at").propertyNames()).containsExactlyInAnyOrder("epoch", "local", "zone", "offset");
        assertThat(ok(200, "GET", "/log?tenant=nobody", null)).isEmpty();
    }

    /** AC-8 */
    @Test
    void noAnswerAndNoLineHoldsAPassword() throws Exception {
        customer("SECRETIVE");
        var good = TestDatabases.empty("secretive");
        String wrong = "wrong-" + UUID.randomUUID();
        var bad = new DatabaseConnection(good.host(), good.port(), "secretive", "secretive", wrong, 3);
        var answers = new ArrayList<Reply>();
        answers.add(system("POST", "/tenants/connection-test", connection(bad)));
        answers.add(system("POST", "/tenants/connection-test", connection(good).replace("\"poolSize\":3", "\"poolSize\":900")));
        answers.add(system("POST", "/tenants", mexican("secretive", "SECRETIVE", bad)));
        answers.add(system("POST", "/tenants", mexican("secretive", "SECRETIVE", bad)));
        answers.add(system("POST", "/tenants/secretive/activate", null));
        answers.add(system("PUT", "/tenants/secretive/connection", connection(good)));
        answers.add(system("POST", "/tenants/secretive/activate", null));
        answers.add(system("PUT", "/tenants/secretive/connection", connection(bad)));
        answers.add(system("GET", "/tenants/secretive", null));
        answers.add(system("GET", "/log?size=200", null));
        assertThat(answers).extracting(Reply::status).containsExactly(409, 400, 201, 409, 200, 200, 200, 409, 200, 200);
        String log = Files.readString(LOG);
        for (String secret : new String[] {good.password(), wrong}) {
            assertThat(answers).noneMatch(answer -> answer.body().toString().contains(secret));
            assertThat(log.contains(secret)).as("in the log").isFalse();
        }
        assertThat(answers).noneMatch(answer -> answer.body().toString().contains("\"password\""));
    }

    /** AC-6 for these calls: a user of a company, however powerful there, opens none of them. */
    @Test
    void aCompanysAdministratorOpensNoSystemCall() throws Exception {
        String admin = token("acme", "admin");
        for (String path : new String[] {"/customers", "/packages", "/programs", "/menu", "/starting-roles", "/starting-roles/VIEWER/controls", "/tenants", "/tenants/globex", "/log"}) {
            assertThat(call("GET", ADDRESS + path, admin, null).status()).as(path).isEqualTo(401);
        }
        assertThat(call("POST", ADDRESS + "/tenants/globex/suspend", admin, null).status()).isEqualTo(401);
    }
}
