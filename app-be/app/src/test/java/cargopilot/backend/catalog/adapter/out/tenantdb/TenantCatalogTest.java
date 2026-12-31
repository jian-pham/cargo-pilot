package cargopilot.backend.catalog.adapter.out.tenantdb;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import cargopilot.backend.RunningApplication;
import cargopilot.backend.catalog.TestDatabases;
import cargopilot.backend.catalog.application.dto.tenant.DatabaseConnection;
import cargopilot.backend.catalog.application.dto.tenant.NewTenant;
import cargopilot.backend.catalog.application.port.in.TenantService;
import cargopilot.backend.catalog.application.port.out.AuditLogStore;
import cargopilot.backend.catalog.application.port.out.PasswordCipher;
import cargopilot.backend.catalog.application.port.out.SubscriptionPackageStore;
import cargopilot.backend.catalog.application.port.out.SubscriptionStore;
import cargopilot.backend.catalog.application.port.out.TenantDatabaseStore;
import cargopilot.backend.catalog.application.port.out.TenantStore;
import cargopilot.backend.catalog.domain.model.AuditAction;
import cargopilot.backend.catalog.domain.model.AuditLog;
import cargopilot.backend.catalog.domain.model.ConnectionFailure;
import cargopilot.backend.catalog.domain.model.Subscription;
import cargopilot.backend.catalog.domain.model.TenantConnection;
import cargopilot.backend.catalog.domain.model.TenantState;
import cargopilot.backend.common.error.Problem;
import jakarta.persistence.EntityManagerFactory;
import jakarta.validation.ConstraintViolationException;
import java.net.InetAddress;
import java.net.ServerSocket;
import java.nio.file.Files;
import java.sql.SQLException;
import java.time.Duration;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;
import javax.sql.DataSource;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.jdbc.core.simple.JdbcClient;

/** Companies added, stopped, moved and lost while the application runs (ADR 0009). AC numbers: tenants-and-subscriptions.md. */
class TenantCatalogTest extends RunningApplication {
    private static final Duration PATIENCE = Duration.ofSeconds(20);

    @Autowired
    TenantService administration;

    @Autowired
    TenantPools pools;

    @Autowired
    TenantStore tenants;

    @Autowired
    TenantDatabaseStore databases;

    @Autowired
    SubscriptionStore subscriptions;

    @Autowired
    SubscriptionPackageStore packages;

    @Autowired
    AuditLogStore audit;

    @Autowired
    PasswordCipher cipher;

    @Autowired
    EntityManagerFactory companyEntities;

    @Autowired
    @Qualifier("catalog")
    EntityManagerFactory catalogEntities;

    @Autowired
    @Qualifier("catalog")
    DataSource catalog;

    private void register(String code, DatabaseConnection connection) {
        administration.register(new NewTenant(code, code + " inc", "DEMO", "MX", "MXN", "America/Mexico_City", "en",
                connection, "BASIC", LocalDate.of(2026, 1, 1), LocalDate.of(2099, 12, 31)));
    }

    private void activate(String code) {
        assertThat(administration.activate(code)).extracting("state", "stateReason").containsExactly(TenantState.ACTIVE, null);
    }

    private ConnectionFailure reason(String code) {
        return tenants.findByCode(code).orElseThrow().getStateReason();
    }

    private int partners(String token) throws Exception {
        return call("GET", "/api/partners", token, null).status();
    }

    private void awaitStatus(int expected, String token) throws Exception {
        long end = System.nanoTime() + PATIENCE.toNanos();
        while (partners(token) != expected && System.nanoTime() < end) {
            Thread.sleep(200);
        }
        assertThat(partners(token)).isEqualTo(expected);
    }

    /** AC-1 */
    @Test
    void aCompanyAddedWhileRunningWorksAndKeepsItsDataApart() throws Exception {
        register("initech", TestDatabases.empty("initech"));
        assertThat(tryLogin("initech", "admin", "cargopilot").status()).as("not active yet").isEqualTo(401);
        activate("initech");

        String token = token("initech", "admin");
        assertThat(call("POST", "/api/partners", token, "{\"code\":\"ONLYINI\",\"name\":\"x\",\"active\":true,\"version\":0}").status()).isEqualTo(201);
        assertThat(call("GET", "/api/partners?q=ONLYINI", token, null).body().path("meta").path("total").asInt()).isEqualTo(1);
        assertThat(call("GET", "/api/partners?q=ONLYINI", token("acme", "admin"), null).body().path("meta").path("total").asInt()).isZero();

        assertThat(audit.findByTenantCodeOrderById("initech")).extracting(AuditLog::getAction).containsExactly(AuditAction.REGISTER, AuditAction.ACTIVATE);
        assertThat(audit.findByTenantCodeOrderById("initech")).allSatisfy(row -> assertThat(row.getCreatedBy()).isEqualTo("system"));
    }

    /** AC-4 */
    @Test
    void aSuspendedCompanyIsRefusedAtOnceAndLooksLikeAWrongPassword() throws Exception {
        register("umbrella", TestDatabases.empty("umbrella"));
        activate("umbrella");
        String token = token("umbrella", "admin");
        assertThat(partners(token)).isEqualTo(200);

        administration.suspend("umbrella");
        assertThat(partners(token)).isEqualTo(401);
        var wrongPassword = tryLogin("acme", "viewer", "wrong");
        assertThat(tryLogin("umbrella", "admin", "cargopilot")).isEqualTo(wrongPassword);
        assertThat(tryLogin("nobody", "admin", "cargopilot")).isEqualTo(wrongPassword);
        assertThatThrownBy(() -> administration.suspend("umbrella")).isInstanceOf(Problem.class);

        activate("umbrella");
        assertThat(partners(token)).isEqualTo(200);
    }

    @Test
    void aDeadDatabaseStopsOnlyItsOwnCompanyAndComesBackByItself() throws Exception {
        register("hooli", TestDatabases.empty("hooli"));
        activate("hooli");
        String hooli = token("hooli", "admin");
        String acme = token("acme", "admin");

        TestDatabases.kill("hooli");
        // From the first call on, also one that was given a connection that had just died.
        var refused = call("GET", "/api/partners", hooli, null);
        assertThat(refused.status()).isEqualTo(503);
        assertThat(refused.body().path("code").asString()).isEqualTo("unavailable");
        assertThat(refused.body().path("status").asInt()).isEqualTo(503);
        assertThat(tryLogin("hooli", "admin", "cargopilot").status()).isEqualTo(503);
        assertThat(partners(acme)).isEqualTo(200);
        assertThat(call("GET", "/actuator/health", null, null).status()).isEqualTo(200);

        // The same call as at the start of the application.
        long start = System.nanoTime();
        pools.openAll(databases.findByTenantState(TenantState.ACTIVE).stream().map(TenantConnection::of).toList());
        assertThat(Duration.ofNanos(System.nanoTime() - start)).isLessThan(Duration.ofSeconds(15));
        assertThat(partners(hooli)).isEqualTo(503);
        assertThat(partners(acme)).isEqualTo(200);

        TestDatabases.server("alter database hooli allow_connections true");
        awaitStatus(200, hooli);
    }

    /** AC-7 */
    @Test
    void aCompanyThatCannotBeOpenedStaysInPreparationAndSaysWhy() throws Exception {
        var good = TestDatabases.empty("soylent");
        try (var silent = new ServerSocket(0, 5, InetAddress.getLoopbackAddress())) {
            int closedPort;
            try (var free = new ServerSocket(0)) {
                closedPort = free.getLocalPort();
            }
            register("soylent", new DatabaseConnection("localhost", closedPort, "soylent", "soylent", good.password(), 3));
            var refused = administration.activate("soylent");
            assertThat(refused.state()).isEqualTo(TenantState.PREPARING);
            assertThat(refused.stateReason()).isNotBlank();
            assertThat(reason("soylent")).isEqualTo(ConnectionFailure.NOT_REACHABLE);

            administration.changeConnection("soylent", new DatabaseConnection("localhost", silent.getLocalPort(), "soylent", "soylent", good.password(), 3));
            long start = System.nanoTime();
            var hanging = administration.activate("soylent");
            assertThat(Duration.ofNanos(System.nanoTime() - start)).isLessThan(Duration.ofSeconds(15));
            assertThat(hanging.state()).isEqualTo(TenantState.PREPARING);
            assertThat(reason("soylent")).isEqualTo(ConnectionFailure.NOT_REACHABLE);
        }
        assertThat(tryLogin("soylent", "admin", "cargopilot").status()).isEqualTo(401);

        administration.changeConnection("soylent", good);
        activate("soylent");
        assertThat(partners(token("soylent", "admin"))).isEqualTo(200);
    }

    @Test
    void anActiveCompanyMovesOnlyToADatabaseThatWorks() throws Exception {
        register("stark", TestDatabases.empty("stark"));
        activate("stark");
        String token = token("stark", "admin");
        call("POST", "/api/partners", token, "{\"code\":\"OLDPLACE\",\"name\":\"x\",\"active\":true,\"version\":0}");

        var target = TestDatabases.empty("stark_moved");
        var wrong = new DatabaseConnection(target.host(), target.port(), target.databaseName(), target.username(), "wrong", 3);
        assertThatThrownBy(() -> administration.changeConnection("stark", wrong)).isInstanceOf(Problem.class).hasMessageContaining("SIGN_IN_REFUSED");
        assertThat(call("GET", "/api/partners?q=OLDPLACE", token, null).body().path("meta").path("total").asInt()).isEqualTo(1);

        administration.changeConnection("stark", target);
        assertThat(call("GET", "/api/partners?q=OLDPLACE", token, null).body().path("meta").path("total").asInt()).isZero();
    }

    /** AC-8 */
    @Test
    void noPasswordIsReadableInTheCatalogTheLogOrTheHealth() throws Exception {
        var connection = TestDatabases.empty("wayne");
        register("wayne", connection);
        String wrong = "wrong-" + UUID.randomUUID();
        administration.changeConnection("wayne", new DatabaseConnection(connection.host(), connection.port(), "wayne", "wayne", wrong, 3));
        administration.activate("wayne");
        assertThat(reason("wayne")).isEqualTo(ConnectionFailure.SIGN_IN_REFUSED);
        administration.changeConnection("wayne", connection);
        activate("wayne");

        var secrets = List.of(connection.password(), wrong, "acme-dev-password", "globex-dev-password", "catalog-dev-password");
        var jdbc = JdbcClient.create(catalog);
        var stored = jdbc.sql("select t::text from catalog.tenant_database t union all select a::text from catalog.audit_log a").query(String.class).list();
        String log = Files.readString(LOG);
        assertThat(log).as("the log is the real one").contains("Database of acme is ready", "tenant-wayne");
        assertThat(connection.toString()).contains("wayne");
        for (String secret : secrets) {
            assertThat(stored).as("stored").noneMatch(row -> row.contains(secret));
            assertThat(log.contains(secret)).as("in the log: " + secret.substring(0, 5)).isFalse();
            assertThat(connection.toString()).doesNotContain(secret);
            assertThat(call("GET", "/actuator/health", null, null).body().toString()).doesNotContain(secret);
        }
        var row = databases.findByTenantCode("wayne").orElseThrow().getPassword();
        assertThat(row.keyId()).isEqualTo("dev");
        assertThat(cipher.decrypt(row)).isEqualTo(connection.password());
    }

    private static String inside(String database, String query) throws SQLException {
        try (var connection = TestDatabases.connect(database, DB.getUsername(), DB.getPassword()); var statement = connection.createStatement()) {
            if (!statement.execute(query)) {
                return null;
            }
            statement.getResultSet().next();
            return statement.getResultSet().getString(1);
        }
    }

    private static final String FIRST_OFFICE = "select string_agg(name || ' ' || time_zone, ', ') from platform.office where code = 'MAIN'";

    /** AC-11: the failure comes after the office was made. Then what the company changed itself is kept. */
    @Test
    void anActivationThatIsRepeatedLeavesOneFirstOffice() throws Exception {
        register("duff", TestDatabases.empty("duff"));
        // The catalog cannot store that it worked, which is the last step.
        var jdbc = JdbcClient.create(catalog);
        jdbc.sql("""
                create function catalog.stop_duff() returns trigger language plpgsql as $$ begin raise exception 'stopped halfway'; end $$""").update();
        jdbc.sql("create trigger stop_duff before update on catalog.tenant for each row when (new.code = 'duff') execute function catalog.stop_duff()").update();
        try {
            assertThatThrownBy(() -> administration.activate("duff")).hasMessageContaining("stopped halfway");
        } finally {
            jdbc.sql("drop trigger stop_duff on catalog.tenant").update();
            jdbc.sql("drop function catalog.stop_duff()").update();
        }
        assertThat(tenants.findByCode("duff").orElseThrow().getState()).isEqualTo(TenantState.PREPARING);
        assertThat(inside("duff", FIRST_OFFICE)).as("the failure was halfway").isEqualTo("Main office America/Mexico_City");
        assertThat(tryLogin("duff", "admin", "cargopilot").status()).isEqualTo(401);

        activate("duff");
        assertThat(inside("duff", FIRST_OFFICE)).isEqualTo("Main office America/Mexico_City");
        // As a screen for offices would.
        inside("duff", "update platform.office set name = 'Monterrey', time_zone = 'America/Monterrey', version = version + 1 where code = 'MAIN'");
        administration.suspend("duff");
        activate("duff");
        assertThat(inside("duff", FIRST_OFFICE)).isEqualTo("Monterrey America/Monterrey");
    }

    @Test
    void aFirstOfficeThatCannotBeMadeStopsTheActivation() throws Exception {
        register("acmebrick", TestDatabases.empty("acmebrick"));
        activate("acmebrick");
        administration.suspend("acmebrick");
        inside("acmebrick", "update platform.office set version = 0, time_zone = 'UTC' where code = 'MAIN'");
        inside("acmebrick", "alter table platform.office add constraint no_mexico check (time_zone <> 'America/Mexico_City')");
        var refused = administration.activate("acmebrick");
        assertThat(refused.state()).isEqualTo(TenantState.SUSPENDED);
        assertThat(reason("acmebrick")).isEqualTo(ConnectionFailure.OTHER);
        assertThat(Files.readString(LOG)).contains("no_mexico");
        assertThat(tryLogin("acmebrick", "admin", "cargopilot").status()).isEqualTo(401);
    }

    private Reply invite(String tenant, String login) throws Exception {
        return call("POST", "/api/system/tenants/" + tenant + "/first-administrator", systemToken("sysadmin"),
                "{\"loginId\":\"%s\",\"displayName\":\"Fay First\",\"email\":\"fay@example.com\"}".formatted(login));
    }

    private Reply choose(String tenant, String token, String password) throws Exception {
        return call("POST", "/api/auth/password-link", null, "{\"tenant\":\"%s\",\"token\":\"%s\",\"password\":\"%s\"}".formatted(tenant, token, password));
    }

    private static String tokenOf(Reply answer, String tenant) {
        assertThat(answer.status()).isEqualTo(201);
        String start = "http://localhost:3000/password#" + tenant + ".";
        String link = answer.body().path("data").path("link").asString();
        assertThat(link).startsWith(start);
        return link.substring(start.length());
    }

    /** One that differs from the catalog is not served. The others are, also when it is found at the start of the application. */
    @Test
    void aDatabaseWithOtherButtonsThanTheCatalogStopsOnlyItsOwnCompany() throws Exception {
        register("massive", TestDatabases.empty("massive"));
        activate("massive");
        administration.suspend("massive");
        inside("massive", "insert into platform.program_control (program_code, code, name, sort_order) values ('ADM_ORG_OFC', 'office:close', 'x', 30)");
        assertThat(administration.activate("massive").state()).isEqualTo(TenantState.SUSPENDED);
        assertThat(Files.readString(LOG)).contains("ProgramButton[program=ADM_ORG_OFC, code=office:close] not in the catalog");

        inside("massive", "delete from platform.program_control where code = 'office:close'");
        activate("massive");
        inside("massive", "insert into platform.program_control (program_code, code, name, sort_order) values ('ADM_ORG_OFC', 'office:close', 'x', 30)");
        pools.openAll(databases.findByTenantState(TenantState.ACTIVE).stream().map(TenantConnection::of).toList());
        // The retries run beside it, so either of them may be the one that opens a database.
        awaitStatus(200, tokenFor("acme", "admin"));
        String refused = "Database of massive is unavailable, will retry: the programs and buttons of the catalog and of the company's database differ";
        long end = System.nanoTime() + PATIENCE.toNanos();
        while (!Files.readString(LOG).contains(refused) && System.nanoTime() < end) {
            Thread.sleep(200);
        }
        assertThat(Files.readString(LOG)).contains(refused);
        assertThat(pools.available()).contains("acme").doesNotContain("massive");
        administration.suspend("massive");
    }

    /** AC-10. The company has no sample data, as in production. */
    @Test
    void theFirstAdministratorChoosesAPasswordAndTheCompanyHasOneOffice() throws Exception {
        register("tyrell", TestDatabases.empty("tyrell"));
        assertThat(invite("tyrell", "fay").body().path("code").asString()).isEqualTo("tenantState");
        activate("tyrell");
        assertThat(inside("tyrell", "select (select count(*) from platform.app_user) + (select count(*) from master.trade_partner)")).isEqualTo("0");

        String token = tokenOf(invite("tyrell", "fay"), "tyrell");
        assertThat(tryLogin("tyrell", "fay", "a good password").status()).isEqualTo(401);
        assertThat(choose("acme", token, "a good password").body().path("code").asString()).isEqualTo("badLink");
        assertThat(choose("nobody", token, "a good password").body().path("code").asString()).isEqualTo("badLink");
        var tooShort = choose("tyrell", token, "elevenchars").body().path("fields").get(0);
        assertThat(tooShort.path("name").asString() + " " + tooShort.path("code").asString()).isEqualTo("password tooShort");
        assertThat(choose("tyrell", token, "a good password").status()).isEqualTo(204);
        assertThat(choose("tyrell", token, "another password").body().path("code").asString()).isEqualTo("badLink");

        var session = tryLogin("tyrell", "fay", "a good password");
        assertThat(session.status()).isEqualTo(200);
        var context = call("GET", "/api/context", session.body().path("data").path("accessToken").asString(), null).body().path("data");
        assertThat(context.path("office").toString()).isEqualTo("{\"code\":\"MAIN\",\"name\":\"Main office\",\"timeZone\":\"America/Mexico_City\"}");
        assertThat(context.path("permissions").toString()).contains("user:write");
        assertThat(inside("tyrell", "select count(*) from platform.office")).isEqualTo("1");
        assertThat(inside("tyrell", "select login_id || ' ' || r.code || ' ' || email || ' ' || u.created_by from platform.app_user u join platform.user_role l on l.user_id = u.id join platform.role r on r.id = l.role_id"))
                .isEqualTo("fay ADMIN fay@example.com sysadmin");
        assertThat(audit.findByTenantCodeOrderById("tyrell")).extracting(AuditLog::getAction)
                .containsExactly(AuditAction.REGISTER, AuditAction.ACTIVATE, AuditAction.FIRST_ADMINISTRATOR_LINK);
        assertThat(audit.findByTenantCodeOrderById("tyrell").getLast()).satisfies(row -> {
            assertThat(row.getCreatedBy()).isEqualTo("sysadmin");
            assertThat(row.getAfterValue()).isEqualTo("{\"loginId\":\"fay\"}");
        });
        String log = Files.readString(LOG);
        assertThat(log.contains(token) || log.contains("a good password")).isFalse();
    }

    @Test
    void anAdministratorWhoLostThePasswordGetsANewLinkAndNobodyElseDoes() throws Exception {
        register("oscorp", TestDatabases.empty("oscorp"));
        activate("oscorp");
        String before = login("oscorp", "admin").path("refreshToken").asString();
        // A user without the role, a second administrator, and a company that does not exist.
        assertThat(invite("oscorp", "viewer").body().path("code").asString()).isEqualTo("notAdministrator");
        assertThat(invite("oscorp", "another").body().path("code").asString()).isEqualTo("administratorExists");
        assertThat(invite("nobody", "admin").status()).isEqualTo(404);
        assertThat(inside("oscorp", "select count(*) from platform.app_user where link_hash is not null or login_id = 'another'")).isEqualTo("0");

        String token = tokenOf(invite("oscorp", "admin"), "oscorp");
        assertThat(call("POST", "/api/auth/refresh", null, "{\"tenant\":\"oscorp\",\"refreshToken\":\"" + before + "\"}").status()).isEqualTo(401);
        assertThat(choose("oscorp", token, "a new password").status()).isEqualTo(204);
        assertThat(tryLogin("oscorp", "admin", "cargopilot").status()).isEqualTo(401);
        assertThat(tryLogin("oscorp", "admin", "a new password").status()).isEqualTo(200);
        assertThat(inside("oscorp", "select display_name from platform.app_user where login_id = 'admin'")).isEqualTo("Administrator");
        // The refused attempts changed nothing, so they are not in the log.
        assertThat(audit.findByTenantCodeOrderById("oscorp")).extracting(AuditLog::getAction)
                .containsExactly(AuditAction.REGISTER, AuditAction.ACTIVATE, AuditAction.FIRST_ADMINISTRATOR_LINK);
    }

    @Test
    void oneCompanysUserCannotOpenAnothersDatabase() throws Exception {
        TestDatabases.connect("cargopilot_acme", "cargopilot_acme", "acme-dev-password").close();
        for (String other : new String[] {"cargopilot_globex", "cargopilot_catalog"}) {
            assertThatThrownBy(() -> TestDatabases.connect(other, "cargopilot_acme", "acme-dev-password"))
                    .as(other).isInstanceOfSatisfying(SQLException.class, e -> assertThat(e.getSQLState()).isEqualTo("42501"));
        }
    }

    @Test
    void theInitScriptMayRunAgain() throws Exception {
        var run = DB.execInContainer("psql", "-U", "cargopilot", "-d", "postgres", "-f", "/docker-entrypoint-initdb.d/init.sql");
        assertThat(run.getExitCode()).as(run.getStderr()).isZero();
    }

    @Test
    void aCompanyHasOneSubscriptionInForceAndKeepsTheOldOnes() throws Exception {
        register("pied", TestDatabases.empty("pied"));
        var tenant = tenants.findByCode("pied").orElseThrow();
        var basic = packages.findByCode("BASIC").orElseThrow();
        subscriptions.saveAndFlush(new Subscription(tenant, basic, LocalDate.of(2100, 1, 1), LocalDate.of(2100, 12, 31)));
        subscriptions.saveAndFlush(new Subscription(tenant, basic, LocalDate.of(2101, 1, 1), null));
        assertThatThrownBy(() -> subscriptions.saveAndFlush(new Subscription(tenant, basic, LocalDate.of(2100, 12, 31), LocalDate.of(2100, 12, 31))))
                .isInstanceOf(DataIntegrityViolationException.class).hasMessageContaining("one_subscription_in_force");
    }

    @Test
    void refusesAnAddressThatCarriesMoreThanAnAddress() {
        for (String host : new String[] {"db.example/x?socketFactory=Evil&a=", "db.example:5432", " ", ""}) {
            assertThatThrownBy(() -> register("evil", new DatabaseConnection(host, 5432, "evil", "evil", "x", 3)))
                    .as(host).isInstanceOf(ConstraintViolationException.class);
        }
        assertThatThrownBy(() -> register("evil", new DatabaseConnection("db.example", 5432, "evil?ssl=false", "evil", "x", 3)))
                .isInstanceOf(ConstraintViolationException.class);
        assertThatThrownBy(() -> administration.register(new NewTenant("evil", "Evil", "DEMO", "MX", "XQQ", "America/Mexico_City", "en",
                new DatabaseConnection("db.example", 5432, "evil", "evil", "x", 3), "BASIC", LocalDate.of(2026, 1, 1), null))).isInstanceOf(Problem.class).hasMessageContaining("currency");
        assertThat(tenants.findByCode("evil")).isEmpty();
    }

    @Test
    void theDatabaseGuardsTheCodeAndTheConnection() throws Exception {
        var jdbc = JdbcClient.create(catalog);
        assertThatThrownBy(() -> jdbc.sql("update catalog.tenant set code = 'other' where code = 'acme'").update()).hasMessageContaining("never changes");
        var acmes = new DatabaseConnection(DB.getHost(), DB.getMappedPort(5432), "cargopilot_acme", "someone", "x", 3);
        assertThatThrownBy(() -> register("thief", acmes)).isInstanceOf(DataIntegrityViolationException.class);
    }

    @Test
    void theLogTakesEveryActionAlsoWithoutACompany() {
        for (AuditAction action : AuditAction.values()) {
            assertThat(audit.saveAndFlush(new AuditLog(action, null, null, "{}")).getId()).as(action.name()).isNotNull();
        }
    }

    @Test
    void entitiesOfTheCatalogAndOfTheCompaniesNeverMeet() {
        var ours = catalogEntities.getMetamodel().getEntities();
        var theirs = companyEntities.getMetamodel().getEntities();
        assertThat(ours).hasSize(14).allSatisfy(e -> assertThat(e.getJavaType().getName()).startsWith("cargopilot.backend.catalog."));
        assertThat(theirs).isNotEmpty().allSatisfy(e -> assertThat(e.getJavaType().getName()).doesNotStartWith("cargopilot.backend.catalog."));
    }

    @Test
    void everyCatalogTableRecordsWhoAndWhen() {
        var missing = JdbcClient.create(catalog).sql("""
                select t.table_name || '.' || c.name
                from information_schema.tables t cross join (values ('id'), ('version'), ('created_by'), ('created_at'), ('updated_by'), ('updated_at')) c(name)
                where t.table_schema = 'catalog' and t.table_name not in ('package_program', 'starting_role_control', 'idempotency_key', 'flyway_schema_history')
                  and not exists (select 1 from information_schema.columns k where k.table_schema = t.table_schema
                    and k.table_name = t.table_name and k.column_name = c.name and k.is_nullable = 'NO')""").query(String.class).list();
        assertThat(missing).isEmpty();
    }
}
