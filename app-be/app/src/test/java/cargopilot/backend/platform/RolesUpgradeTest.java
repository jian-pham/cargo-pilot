package cargopilot.backend.platform;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import cargopilot.backend.RunningApplication;
import cargopilot.backend.catalog.TestDatabases;
import cargopilot.backend.common.tenancy.TenantContext;
import cargopilot.backend.common.tenancy.adapter.persistence.SchemaMigrations;
import java.util.List;
import java.util.stream.Collectors;
import java.util.stream.Stream;
import org.flywaydb.core.Flyway;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.jdbc.datasource.DriverManagerDataSource;

/** A company that has users already keeps every right of each of them. */
class RolesUpgradeTest extends RunningApplication {
    @Autowired
    SchemaMigrations migrations;

    @Autowired
    JdbcClient jdbc;

    private static final String RIGHTS = """
            select c.code from platform.program_control c where c.code in (select p.permission from platform.app_user u join platform.user_role l on l.user_id = u.id
              join platform.role r on r.id = l.role_id join platform.role_permission p on p.role_code = r.code where u.login_id = :user)
              or exists (select 1 from platform.app_user u join platform.user_role l on l.user_id = u.id join platform.role r on r.id = l.role_id
              where u.login_id = :user and r.system) order by c.code""";

    @ParameterizedTest
    @ValueSource(strings = {"7", "8"})
    void everyUserKeepsTheirRights(String version) throws Exception {
        String name = "upgrade_from_" + version;
        var at = TestDatabases.empty(name);
        var database = new DriverManagerDataSource("jdbc:postgresql://" + at.host() + ":" + at.port() + "/" + name, name, at.password());
        Flyway.configure().dataSource(database).schemas("platform").locations("classpath:db/migration/platform").target(version).load().migrate();
        var sql = JdbcClient.create(database);
        sql.sql("insert into platform.role (code, name) values ('CLERK', 'Own role')").update();
        sql.sql("insert into platform.role_permission values ('CLERK', 'partner:write'), ('CLERK', 'user:write')").update();
        for (String role : List.of("ADMIN", "OPERATOR", "ACCOUNTANT", "VIEWER", "CLERK")) {
            sql.sql("insert into platform.app_user (login_id, password_hash, display_name, role_code) values (lower(:role), 'x', 'x', :role)").param("role", role).update();
        }
        String before = "select p.permission from platform.app_user u join platform.role_permission p on p.role_code = u.role_code where u.login_id = :user";
        var had = Stream.of("admin", "operator", "accountant", "viewer", "clerk")
                .collect(Collectors.toMap(user -> user, user -> sql.sql(before).param("user", user).query(String.class).list()));

        // As the application does when it starts.
        migrations.migrateTenant(name, database);

        assertThat(had.get("admin")).contains("partner:write", "user:write", "activity:read");
        had.forEach((user, rights) -> {
            var now = sql.sql(RIGHTS).param("user", user).query(String.class).list();
            if (user.equals("admin")) {
                assertThat(now).containsAll(rights).contains("user:read", "role:read", "role:write", "menu:read", "menu:write");
            } else {
                // Whoever had trade partners has locations alike, and whoever saved users goes on making links for them.
                var gained = Stream.concat(rights.stream().filter(right -> right.startsWith("partner:")).map(right -> right.replace("partner:", "location:")),
                        rights.stream().filter("user:write"::equals).map(right -> "user:password-link"));
                assertThat(now).as(user).containsExactlyInAnyOrderElementsOf(Stream.concat(rights.stream(), gained).toList());
            }
        });
        assertThat(sql.sql("select count(*) from platform.user_role").query(Integer.class).single()).isEqualTo(5);
        assertThat(sql.sql("select count(*) from platform.app_user where role_code is not null").query(Integer.class).single()).isZero();
        assertThat(sql.sql("select program_code from platform.program_control where code = 'activity:read'").query(String.class).single()).isEqualTo("ADM_LOG_ACT");
    }

    /** The sample users come from a migration that is older than the table of their roles. */
    @Test
    void theSampleUsersHaveOneRoleEach() {
        assertThat(TenantContext.call("acme", () -> jdbc.sql("""
                select u.login_id || ' ' || r.code from platform.app_user u join platform.user_role l on l.user_id = u.id join platform.role r on r.id = l.role_id
                where u.login_id in ('admin', 'ops', 'acc', 'viewer') order by 1""").query(String.class).list()))
                .containsExactly("acc ACCOUNTANT", "admin ADMIN", "ops OPERATOR", "viewer VIEWER");
    }

    @Test
    void aRoleHoldsOnlyWhatLooksLikeARight() {
        assertThatThrownBy(() -> TenantContext.call("acme", () -> jdbc.sql("insert into platform.role_permission values ('VIEWER', 'nothing')").update()))
                .hasMessageContaining("role_permission_form");
    }
}
