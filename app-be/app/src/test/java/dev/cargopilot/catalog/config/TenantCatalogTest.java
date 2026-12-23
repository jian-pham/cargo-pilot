package dev.cargopilot.catalog.config;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import dev.cargopilot.RunningApplication;
import dev.cargopilot.catalog.service.PasswordCipherService;
import dev.cargopilot.catalog.constant.AuditAction;
import dev.cargopilot.catalog.constant.TenantState;
import dev.cargopilot.catalog.dto.DatabaseConnection;
import dev.cargopilot.catalog.dto.NewTenant;
import dev.cargopilot.catalog.entity.AuditLog;
import dev.cargopilot.catalog.entity.Subscription;
import dev.cargopilot.catalog.repository.AuditLogRepository;
import dev.cargopilot.catalog.repository.SubscriptionPackageRepository;
import dev.cargopilot.catalog.repository.SubscriptionRepository;
import dev.cargopilot.catalog.repository.TenantDatabaseRepository;
import dev.cargopilot.catalog.repository.TenantRepository;
import dev.cargopilot.catalog.service.TenantService;
import dev.cargopilot.common.error.Problem;
import jakarta.persistence.EntityManagerFactory;
import jakarta.validation.ConstraintViolationException;
import java.net.InetAddress;
import java.net.ServerSocket;
import java.nio.file.Files;
import java.sql.Connection;
import java.sql.DriverManager;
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
    TenantRepository tenants;

    @Autowired
    TenantDatabaseRepository databases;

    @Autowired
    SubscriptionRepository subscriptions;

    @Autowired
    SubscriptionPackageRepository packages;

    @Autowired
    AuditLogRepository audit;

    @Autowired
    PasswordCipherService cipher;

    @Autowired
    EntityManagerFactory companyEntities;

    @Autowired
    @Qualifier("catalog")
    EntityManagerFactory catalogEntities;

    @Autowired
    @Qualifier("catalog")
    DataSource catalog;

    private static Connection connect(String database, String user, String password) throws SQLException {
        return DriverManager.getConnection("jdbc:postgresql://" + DB.getHost() + ":" + DB.getMappedPort(5432) + "/" + database, user, password);
    }

    /** What the operator does by hand before a company is registered. */
    private static void server(String... statements) throws SQLException {
        try (var connection = connect("postgres", DB.getUsername(), DB.getPassword()); var statement = connection.createStatement()) {
            for (String sql : statements) {
                statement.execute(sql);
            }
        }
    }

    private static DatabaseConnection emptyDatabase(String name) throws SQLException {
        String password = "secret-" + UUID.randomUUID();
        server("create role " + name + " login password '" + password + "'", "create database " + name + " owner " + name,
                "revoke all on database " + name + " from public");
        return new DatabaseConnection(DB.getHost(), DB.getMappedPort(5432), name, name, password, 3);
    }

    private static void kill(String database) throws SQLException {
        server("alter database " + database + " allow_connections false",
                "select pg_terminate_backend(pid) from pg_stat_activity where datname = '" + database + "'");
    }

    private void register(String code, DatabaseConnection connection) {
        administration.register(new NewTenant(code, code + " inc", "DEMO", "MX", "MXN", "America/Mexico_City", "en"), connection);
    }

    private void activate(String code) {
        assertThat(administration.activate(code)).extracting("state", "reason").containsExactly(TenantState.ACTIVE, null);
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
        register("initech", emptyDatabase("initech"));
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
        register("umbrella", emptyDatabase("umbrella"));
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
        register("hooli", emptyDatabase("hooli"));
        activate("hooli");
        String hooli = token("hooli", "admin");
        String acme = token("acme", "admin");

        kill("hooli");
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

        server("alter database hooli allow_connections true");
        awaitStatus(200, hooli);
    }

    /** AC-7 */
    @Test
    void aCompanyThatCannotBeOpenedStaysInPreparationAndSaysWhy() throws Exception {
        var good = emptyDatabase("soylent");
        try (var silent = new ServerSocket(0, 5, InetAddress.getLoopbackAddress())) {
            int closedPort;
            try (var free = new ServerSocket(0)) {
                closedPort = free.getLocalPort();
            }
            register("soylent", new DatabaseConnection("localhost", closedPort, "soylent", "soylent", good.password(), 3));
            var refused = administration.activate("soylent");
            assertThat(refused.state()).isEqualTo(TenantState.PREPARING);
            assertThat(refused.reason()).contains("refused");

            administration.changeConnection("soylent", new DatabaseConnection("localhost", silent.getLocalPort(), "soylent", "soylent", good.password(), 3));
            long start = System.nanoTime();
            var hanging = administration.activate("soylent");
            assertThat(Duration.ofNanos(System.nanoTime() - start)).isLessThan(Duration.ofSeconds(15));
            assertThat(hanging.state()).isEqualTo(TenantState.PREPARING);
            assertThat(hanging.reason()).isNotBlank();
        }
        assertThat(tryLogin("soylent", "admin", "cargopilot").status()).isEqualTo(401);

        administration.changeConnection("soylent", good);
        activate("soylent");
        assertThat(partners(token("soylent", "admin"))).isEqualTo(200);
    }

    @Test
    void anActiveCompanyMovesOnlyToADatabaseThatWorks() throws Exception {
        register("stark", emptyDatabase("stark"));
        activate("stark");
        String token = token("stark", "admin");
        call("POST", "/api/partners", token, "{\"code\":\"OLDPLACE\",\"name\":\"x\",\"active\":true,\"version\":0}");

        var target = emptyDatabase("stark_moved");
        var wrong = new DatabaseConnection(target.host(), target.port(), target.databaseName(), target.username(), "wrong", 3);
        assertThatThrownBy(() -> administration.changeConnection("stark", wrong)).isInstanceOf(Problem.class).hasMessageContaining("authentication failed");
        assertThat(call("GET", "/api/partners?q=OLDPLACE", token, null).body().path("meta").path("total").asInt()).isEqualTo(1);

        administration.changeConnection("stark", target);
        assertThat(call("GET", "/api/partners?q=OLDPLACE", token, null).body().path("meta").path("total").asInt()).isZero();
    }

    /** AC-8 */
    @Test
    void noPasswordIsReadableInTheCatalogTheLogOrTheHealth() throws Exception {
        var connection = emptyDatabase("wayne");
        register("wayne", connection);
        String wrong = "wrong-" + UUID.randomUUID();
        administration.changeConnection("wayne", new DatabaseConnection(connection.host(), connection.port(), "wayne", "wayne", wrong, 3));
        assertThat(administration.activate("wayne").reason()).contains("authentication failed").doesNotContain(wrong);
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

    @Test
    void oneCompanysUserCannotOpenAnothersDatabase() throws Exception {
        connect("cargopilot_acme", "cargopilot_acme", "acme-dev-password").close();
        for (String other : new String[] {"cargopilot_globex", "cargopilot_catalog"}) {
            assertThatThrownBy(() -> connect(other, "cargopilot_acme", "acme-dev-password"))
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
        register("pied", emptyDatabase("pied"));
        var tenant = tenants.findByCode("pied").orElseThrow();
        var basic = packages.findByCode("BASIC").orElseThrow();
        subscriptions.saveAndFlush(new Subscription(tenant, basic, LocalDate.of(2026, 1, 1), LocalDate.of(2026, 12, 31)));
        subscriptions.saveAndFlush(new Subscription(tenant, basic, LocalDate.of(2027, 1, 1), null));
        assertThatThrownBy(() -> subscriptions.saveAndFlush(new Subscription(tenant, basic, LocalDate.of(2026, 12, 31), LocalDate.of(2026, 12, 31))))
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
        assertThatThrownBy(() -> administration.register(new NewTenant("evil", "Evil", "DEMO", "MX", "XQQ", "America/Mexico_City", "en"),
                new DatabaseConnection("db.example", 5432, "evil", "evil", "x", 3))).isInstanceOf(Problem.class).hasMessageContaining("currency");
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
        assertThat(ours).hasSize(9).allSatisfy(e -> assertThat(e.getJavaType().getName()).startsWith("dev.cargopilot.catalog."));
        assertThat(theirs).isNotEmpty().allSatisfy(e -> assertThat(e.getJavaType().getName()).doesNotStartWith("dev.cargopilot.catalog."));
    }

    @Test
    void everyCatalogTableRecordsWhoAndWhen() {
        var missing = JdbcClient.create(catalog).sql("""
                select t.table_name || '.' || c.name
                from information_schema.tables t cross join (values ('id'), ('version'), ('created_by'), ('created_at'), ('updated_by'), ('updated_at')) c(name)
                where t.table_schema = 'catalog' and t.table_name not in ('package_program', 'flyway_schema_history')
                  and not exists (select 1 from information_schema.columns k where k.table_schema = t.table_schema
                    and k.table_name = t.table_name and k.column_name = c.name and k.is_nullable = 'NO')""").query(String.class).list();
        assertThat(missing).isEmpty();
    }
}
