package cargopilot.backend.master;

import static org.assertj.core.api.Assertions.assertThat;

import cargopilot.backend.catalog.TestDatabases;
import cargopilot.backend.common.tenancy.TenantContext;
import cargopilot.backend.common.time.TimeZones;
import cargopilot.backend.master.api.LocationLookup;
import cargopilot.backend.platform.CompanyTest;
import java.time.ZoneId;
import java.util.List;
import java.util.Map;
import java.util.Set;
import org.flywaydb.core.Flyway;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.jdbc.datasource.DriverManagerDataSource;
import tools.jackson.databind.JsonNode;

/** The calls for locations. AC and rule numbers: app-document/01-business/locations.md. */
class LocationsTest extends CompanyTest {
    private static final String PATH = "/api/locations";
    private static final String NEW = "{\"code\":\"%s\",\"name\":\" %s \",\"kinds\":[%s],\"timeZone\":\"%s\"}";
    private static final String OWN = "{\"code\":\"%s\",\"name\":\"Depot\",\"country\":%s,\"kinds\":[%s],\"timeZone\":\"Asia/Ho_Chi_Minh\"}";
    private static final String CHANGE = "{\"name\":\"%s\",\"kinds\":[\"SEAPORT\"],\"timeZone\":\"%s\",\"active\":%s,\"version\":%d}";
    private static final String SAIGON = "Asia/Ho_Chi_Minh";

    @Autowired
    JdbcClient jdbc;

    @Autowired
    LocationLookup lookup;

    private JsonNode add(String token, String code) throws Exception {
        return done("POST", PATH, token, NEW.formatted(code, "Test " + code, "\"SEAPORT\"", SAIGON));
    }

    private static String path(JsonNode location) {
        return PATH + "/" + location.path("id").asLong();
    }

    private List<String> codes(String token, String query) throws Exception {
        return done("GET", PATH + "?size=200&" + query, token, null).findValuesAsString("code");
    }

    private void refusedField(String field, String token, String body) throws Exception {
        var reply = call("POST", PATH, token, body);
        assertThat(reply.status()).as(body).isEqualTo(400);
        assertThat(reply.body().path("fields").findValuesAsString("name")).as(body).contains(field);
    }

    @Test
    void ac1AnOperatorAddsASeaport() throws Exception {
        String ops = token("acme", "ops");
        var made = done("POST", PATH, ops, NEW.formatted("VNZAA", "New port", "\"AIRPORT\",\"SEAPORT\"", SAIGON));
        assertThat(made.path("name").asString()).isEqualTo("New port");
        assertThat(made.path("country").asString()).isEqualTo("VN");
        assertThat(made.path("kinds").toString()).isEqualTo("[\"SEAPORT\",\"AIRPORT\"]");
        assertThat(made.path("active").asBoolean()).isTrue();
        assertThat(done("GET", path(made), ops, null)).isEqualTo(made);
        assertThat(done("GET", PATH + "?q=vnzaa", ops, null)).containsExactly(made);
        refused(404, "notFound", "GET", PATH + "/99999999", ops, null);
    }

    @Test
    void ac2ACodeIsUsedOnceInACompany() throws Exception {
        String acme = token("acme", "admin");
        add(acme, "VNZAB");
        refused(409, "conflict", "POST", PATH, acme, NEW.formatted("VNZAB", "x", "\"SEAPORT\"", SAIGON));
        add(token("globex", "admin"), "VNZAB");
    }

    @Test
    void ac3AWrongCodeOrCountryIsMarked() throws Exception {
        String admin = token("acme", "admin");
        for (String code : List.of("VNH1H", "HAIPHONG", "vnhph", "VNHP", "X-A", "X-DEPOT-1", "X-TOOLONG12", "ZZABC", "XXABC", " ")) {
            refusedField("code", admin, NEW.formatted(code, "x", "\"INLAND\"", SAIGON));
        }
        refusedField("country", admin, OWN.formatted("X-NOLAND", "\"ZZ\"", "\"INLAND\""));
        refusedField("country", admin, OWN.formatted("X-NOLAND", "null", "\"INLAND\""));
        refusedField("country", admin, OWN.formatted("VNZAC", "\"SG\"", "\"SEAPORT\""));
        refusedField("kinds", admin, NEW.formatted("VNZAC", "x", "", SAIGON));
        refusedField("name", admin, NEW.formatted("VNZAC", "", "\"SEAPORT\"", SAIGON));
    }

    @Test
    void everythingThatIsWrongIsSaidAtOnce() throws Exception {
        var reply = call("POST", PATH, token("acme", "admin"), OWN.formatted("X-WRONG", "\"ZZ\"", "\"SEAPORT\"").replace(SAIGON, "Nowhere/City"));
        assertThat(reply.status()).isEqualTo(400);
        assertThat(reply.body().path("fields").findValuesAsString("name")).containsExactlyInAnyOrder("country", "kinds", "timeZone");
    }

    @Test
    void ac4ATimeZoneIsAPlace() throws Exception {
        String admin = token("acme", "admin");
        for (String zone : List.of("", "+7", "+07:00", "UTC+7", "Etc/GMT-7", "Nowhere/City")) {
            refusedField("timeZone", admin, NEW.formatted("VNZAD", "x", "\"SEAPORT\"", zone));
        }
        refusedField("timeZone", admin, "{\"code\":\"VNZAD\",\"name\":\"x\",\"kinds\":[\"SEAPORT\"]}");
    }

    @Test
    void ac5APlaceWithoutUnLocodeIsInlandOnly() throws Exception {
        String admin = token("acme", "admin");
        refusedField("kinds", admin, OWN.formatted("X-DEPOT1", "\"VN\"", "\"SEAPORT\""));
        refusedField("kinds", admin, OWN.formatted("X-DEPOT1", "\"VN\"", "\"INLAND\",\"AIRPORT\""));
        var made = done("POST", PATH, admin, OWN.formatted("X-DEPOT1", "\"VN\"", "\"INLAND\""));
        assertThat(made.path("country").asString()).isEqualTo("VN");
        // Also when it is changed later.
        refused(400, "validation", "PUT", path(made), admin, CHANGE.formatted("x", SAIGON, true, 0));
    }

    @Test
    void ac6Ac9Ac11AChangeKeepsTheCodeIsRecordedAndNeedsTheLatestVersion() throws Exception {
        String admin = token("acme", "admin");
        var made = add(admin, "VNZAE");
        var changed = done("PUT", path(made), admin, CHANGE.formatted("Renamed", "Asia/Bangkok", true, 0).replace("{\"name\"", "{\"code\":\"VNZZZ\",\"name\""));
        assertThat(changed.path("code").asString()).as("AC-6").isEqualTo("VNZAE");
        assertThat(changed.path("version").asInt()).isEqualTo(1);
        refused(409, "staleVersion", "PUT", path(made), admin, CHANGE.formatted("Late", SAIGON, true, 0));

        var lines = done("GET", path(made) + "/history", admin, null);
        assertThat(lines.findValuesAsString("action")).as("AC-11").containsExactly("UPDATE", "CREATE");
        assertThat(lines.get(0).path("loginId").asString()).isEqualTo("admin");
        assertThat(lines.get(0).path("changes").toString()).contains("Renamed", SAIGON, "Asia/Bangkok");
        refused(404, "notFound", "GET", PATH + "/99999999/history", admin, null);
    }

    @Test
    void ac7AFieldForAPortOffersActiveSeaportsOnly() throws Exception {
        String admin = token("acme", "admin");
        var made = add(admin, "VNZAF");
        assertThat(codes(admin, "kind=SEAPORT&active=true")).contains("VNZAF", "VNHPH").doesNotContain("CNPVG");
        done("PUT", path(made), admin, CHANGE.formatted("Closed", SAIGON, false, 0));
        assertThat(codes(admin, "kind=SEAPORT&active=true")).doesNotContain("VNZAF");
        assertThat(codes(admin, "active=false")).contains("VNZAF").doesNotContain("VNHPH");

        // A record that has it still finds it.
        long id = made.path("id").asLong();
        TenantContext.call("acme", () -> {
            var ref = lookup.find(id).orElseThrow();
            assertThat(ref.active()).isFalse();
            assertThat(ref.seaport()).isTrue();
            assertThat(ref.timeZone()).isEqualTo(ZoneId.of(SAIGON));
            assertThat(lookup.findAll(Set.of(id, 99999999L))).isEqualTo(Map.of(id, ref));
            return null;
        });
    }

    @Test
    void ac8TheListIsSearchedAndFiltered() throws Exception {
        String viewer = token("globex", "viewer");
        assertThat(codes(viewer, "q=haip")).containsExactly("VNHPH");
        assertThat(codes(viewer, "q=VNH")).containsExactly("VNHAN", "VNHPH");
        assertThat(codes(viewer, "q=singapore")).containsExactly("SGSIN");
        assertThat(codes(viewer, "q=vietnam")).as("the name of the country").contains("VNHPH", "VNSGN").doesNotContain("SGSIN");
        assertThat(codes(viewer, "q=%25")).isEmpty();
        assertThat(codes(viewer, "kind=AIRPORT")).contains("CNPVG", "VNHPH").doesNotContain("CNSHG");
        assertThat(codes(viewer, "kind=SEAPORT&q=shanghai")).containsExactly("CNSHG");
        refused(400, "validation", "GET", PATH + "?kind=MOON", viewer, null);
        var page = call("GET", PATH + "?size=10&page=1", viewer, null).body();
        assertThat(page.path("data")).hasSize(10);
        assertThat(page.path("meta").path("total").asInt()).isGreaterThanOrEqualTo(56);
    }

    @Test
    void ac10AViewerReadsOnly() throws Exception {
        String viewer = token("acme", "viewer");
        var one = done("GET", PATH + "?q=SGSIN", viewer, null).get(0);
        refused(403, "forbidden", "POST", PATH, viewer, NEW.formatted("VNZAG", "x", "\"SEAPORT\"", SAIGON));
        refused(403, "forbidden", "PUT", path(one), viewer, CHANGE.formatted("x", SAIGON, true, 0));
        refused(403, "forbidden", "GET", PATH, userWith("acme", "loc-none", "UTC", "partner:read"), null);
    }

    @Test
    void ac12ANewCompanyStartsWithTheList() throws Exception {
        String rows = "select code || ' ' || time_zone from master.location where created_by = 'system' order by code";
        var globex = TenantContext.call("globex", () -> jdbc.sql(rows).query(String.class).list());
        assertThat(globex).hasSize(56).contains("VNHPH Asia/Ho_Chi_Minh", "CNSHG Asia/Shanghai", "USHOU America/Chicago")
                .allMatch(row -> TimeZones.find(row.substring(6)).isPresent());
    }

    /** A company that works today: its partners and roles stay, and it gets the list and the rights. */
    @Test
    void ac12AnExistingCompanyGetsTheListAndTheRights() throws Exception {
        var at = TestDatabases.empty("upgrade_locations");
        var database = new DriverManagerDataSource("jdbc:postgresql://" + at.host() + ":" + at.port() + "/upgrade_locations", "upgrade_locations", at.password());
        var sql = JdbcClient.create(database);
        migrate(database, "master", "1");
        migrate(database, "platform", "18");
        sql.sql("insert into platform.role (code, name) values ('CLERK', 'Own role'), ('PEOPLE', 'Own role')").update();
        sql.sql("insert into platform.role_permission values ('CLERK', 'partner:read'), ('PEOPLE', 'user:read')").update();
        migrate(database, "master", "2");
        migrate(database, "platform", "19");
        assertThat(sql.sql("select count(*) from master.location").query(Integer.class).single()).isEqualTo(56);
        assertThat(sql.sql("select role_code || ' ' || permission from platform.role_permission where role_code in ('CLERK', 'OPERATOR', 'PEOPLE', 'VIEWER') order by 1").query(String.class).list())
                .containsExactly("CLERK location:read", "CLERK partner:read", "OPERATOR location:read", "OPERATOR location:write", "OPERATOR partner:read", "OPERATOR partner:write",
                        "PEOPLE user:read", "VIEWER location:read", "VIEWER partner:read");

        at = TestDatabases.empty("upgrade_sold");
        var sold = new DriverManagerDataSource("jdbc:postgresql://" + at.host() + ":" + at.port() + "/upgrade_sold", "upgrade_sold", at.password());
        sql = JdbcClient.create(sold);
        migrate(sold, "catalog", "16");
        sql.sql("insert into catalog.package (code, name, max_users, created_by, created_at, updated_by, updated_at) values ('WITH', 'x', 5, 'a', now(), 'a', now()), ('WITHOUT', 'x', 5, 'a', now(), 'a', now())").update();
        sql.sql("insert into catalog.package_program select p.id, g.id from catalog.package p, catalog.program g where p.code = 'WITH' and g.code = 'MDM_CMP_PTN'").update();
        migrate(sold, "catalog", "17");
        assertThat(sql.sql("select p.code || ' ' || g.code from catalog.package_program l join catalog.package p on p.id = l.package_id join catalog.program g on g.id = l.program_id order by 1").query(String.class).list())
                .containsExactly("WITH MDM_CMP_PTN", "WITH MDM_LOC_LCN");
    }

    private static void migrate(DriverManagerDataSource database, String schema, String version) {
        Flyway.configure().dataSource(database).schemas(schema).locations("classpath:db/migration/" + schema).target(version).load().migrate();
    }
}
