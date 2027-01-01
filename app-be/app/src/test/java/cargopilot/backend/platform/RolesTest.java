package cargopilot.backend.platform;

import static org.assertj.core.api.Assertions.assertThat;

import cargopilot.backend.common.tenancy.TenantContext;
import java.time.LocalDate;
import java.time.ZoneId;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.simple.JdbcClient;

/** The calls for roles. AC and rule numbers: app-document/01-business/roles-and-permissions.md. */
class RolesTest extends CompanyTest {
    private static final String PARTNER = "{\"code\":\"%s\",\"name\":\"x\",\"active\":true,\"version\":0}";

    @Autowired
    JdbcClient jdbc;

    @Test
    void ac1OneCompanyNeverReachesTheRolesOfAnother() throws Exception {
        String acme = token("acme", "admin");
        String globex = token("globex", "admin");
        long made = done("POST", "/api/roles", acme, "{\"code\":\"ROL-ACME\",\"name\":\"Only here\"}").path("role").path("id").asLong();
        assertThat(done("GET", "/api/roles?q=ROL-ACME", globex, null)).isEmpty();
        refused(404, "notFound", "GET", "/api/roles/" + made + "/controls", globex, null);
        refused(404, "notFound", "DELETE", "/api/roles/" + made, globex, null);

        // Every company starts with a role of the same code and even the same number.
        long operator = role(acme, "OPERATOR");
        assertThat(role(globex, "OPERATOR")).isEqualTo(operator);
        allow(acme, "OPERATOR", "\"partner:read\"");
        assertThat(given(done("GET", "/api/roles/" + operator + "/controls", acme, null))).containsExactly("partner:read");
        assertThat(given(done("GET", "/api/roles/" + operator + "/controls", globex, null))).containsExactly("partner:read", "partner:write", "location:read", "location:write");
        allow(acme, "OPERATOR", "\"partner:read\",\"partner:write\",\"location:read\",\"location:write\"");
    }

    @Test
    void theTableOfARoleNamesScreensAndControls() throws Exception {
        String admin = token("acme", "admin");
        var viewer = done("GET", "/api/roles/" + role(admin, "VIEWER") + "/controls", admin, null);
        assertThat(viewer.path("role").path("system").asBoolean()).isFalse();
        assertThat(viewer.path("controls").get(16).toString())
                .isEqualTo("{\"code\":\"partner:read\",\"name\":\"Open\",\"programCode\":\"MDM_CMP_PTN\",\"programName\":\"Trade partners\",\"given\":true,\"shared\":false}");
        assertThat(viewer.path("controls").findValuesAsString("code"))
                .containsExactly("trial-bill:read", "trial-bill:write", "demo-form:read", "demo-form:write", "demo-form:confirm-order", "demo-form:issue-order", "demo-form:cancel-order",
                        "demo-lines:read", "demo-lines:write", "demo-lines:confirm-order", "demo-lines:issue-order", "demo-lines:cancel-order", "demo-grid:read", "demo-grid:write", "demo-bl:read", "demo-bl:write", "partner:read", "partner:write", "location:read", "location:write", "office:read", "office:write", "user:read", "user:write", "user:password-link", "role:read", "role:write", "menu:read", "menu:write", "option:read", "option:write",
                        "choice-list:read", "choice-list:write", "activity:read");
        assertThat(viewer.path("controls").get(22).path("programCode").asString()).isEqualTo("ADM_ORG_USR");
        // Rule 2: every one, without a list.
        assertThat(given(done("GET", "/api/roles/" + role(admin, "ADMIN") + "/controls", admin, null))).hasSize(34);
    }

    @Test
    void ac3AndAc9ARoleIsMadeGivenAndTakenBack() throws Exception {
        String admin = token("acme", "admin");
        // Rule 5: saving includes opening the screen.
        var made = done("POST", "/api/roles", admin, "{\"code\":\"ROL-CLERK\",\"name\":\" Clerk \",\"controls\":[\"partner:write\"]}");
        assertThat(made.path("role").path("name").asString()).isEqualTo("Clerk");
        assertThat(given(made)).containsExactly("partner:read", "partner:write");
        String clerk = userWith("acme", "rol-clerk", "UTC");
        give("rol-clerk", "ROL-CLERK");
        assertThat(call("POST", "/api/partners", clerk, PARTNER.formatted("ROL-ONE")).status()).isEqualTo(201);

        assertThat(given(allow(admin, "ROL-CLERK", "\"partner:read\""))).containsExactly("partner:read");
        refused(403, "forbidden", "POST", "/api/partners", clerk, PARTNER.formatted("ROL-TWO"));
        assertThat(done("GET", "/api/context", clerk, null).path("programs").get(0).path("controls").findValuesAsString("code")).containsExactly("partner:read");

        String changes = TenantContext.call("acme", () -> jdbc.sql("""
                select login_id || ' ' || changes::text from common.change_log where entity = 'Role' and record_code = 'ROL-CLERK' order by id desc limit 1""")
                .query(String.class).single());
        assertThat(changes).as("rule 11").isEqualTo("admin {\"permissions\": [[\"partner:write\"], []]}");
    }

    private void give(String login, String role) {
        TenantContext.call("acme", () -> jdbc.sql("""
                insert into platform.user_role select u.id, r.id from platform.app_user u, platform.role r where u.login_id = ? and r.code = ?""")
                .params(login, role).update());
    }

    @Test
    void ac8NobodyGivesARoleARightTheyDoNotHave() throws Exception {
        String admin = token("acme", "admin");
        done("POST", "/api/roles", admin, "{\"code\":\"ROL-LIMIT\",\"name\":\"x\",\"controls\":[\"partner:read\",\"partner:write\",\"activity:read\"]}");
        String helper = userWith("acme", "rol-helper", "UTC", "role:read", "role:write", "partner:read");
        String path = "/api/roles/" + role(admin, "ROL-LIMIT") + "/controls";

        refused(409, "notYoursToGive", "POST", "/api/roles", helper, "{\"code\":\"ROL-MORE\",\"name\":\"x\",\"controls\":[\"user:write\"]}");
        refused(409, "notYoursToGive", "PUT", "/api/roles/" + role(helper, "VIEWER") + "/controls", helper,
                "{\"controls\":[\"partner:read\",\"partner:write\"],\"version\":%d}".formatted(done("GET", "/api/roles/" + role(helper, "VIEWER") + "/controls", helper, null).path("role").path("version").asInt()));
        // Also not to the role they have themselves.
        refused(409, "notYoursToGive", "PUT", "/api/roles/" + role(helper, "rol-helper") + "/controls", helper, "{\"controls\":[\"role:write\",\"user:write\"],\"version\":0}");
        // What the role has already is not given again, and may be taken away.
        int version = done("GET", path, helper, null).path("role").path("version").asInt();
        var kept = done("PUT", path, helper, "{\"controls\":[\"partner:write\"],\"version\":%d}".formatted(version));
        assertThat(given(kept)).containsExactly("partner:read", "partner:write");
        refused(409, "notYoursToGive", "PUT", path, helper, "{\"controls\":[\"activity:read\"],\"version\":%d}".formatted(kept.path("role").path("version").asInt()));
    }

    @Test
    void administratorsAndRolesInUseStayAsTheyAre() throws Exception {
        String admin = token("acme", "admin");
        String path = "/api/roles/" + role(admin, "ADMIN");
        refused(409, "roleIsSystem", "PUT", path, admin, "{\"name\":\"x\",\"version\":0}");
        refused(409, "roleIsSystem", "PUT", path + "/controls", admin, "{\"controls\":[],\"version\":0}");
        refused(409, "roleIsSystem", "DELETE", path, admin, null);
        refused(409, "roleInUse", "DELETE", "/api/roles/" + role(admin, "VIEWER"), admin, null);

        var made = done("POST", "/api/roles", admin, "{\"code\":\"ROL-BRIEF\",\"name\":\"x\",\"controls\":[\"partner:read\"]}").path("role");
        String brief = "/api/roles/" + made.path("id").asLong();
        assertThat(done("PUT", brief, admin, "{\"name\":\"Renamed\",\"version\":%d}".formatted(made.path("version").asInt())).path("name").asString()).isEqualTo("Renamed");
        refused(409, "staleVersion", "PUT", brief, admin, "{\"name\":\"Again\",\"version\":%d}".formatted(made.path("version").asInt()));
        refused(409, "conflict", "POST", "/api/roles", admin, "{\"code\":\"ROL-BRIEF\",\"name\":\"x\"}");
        refused(400, "validation", "POST", "/api/roles", admin, "{\"code\":\"small letters\",\"name\":\"x\"}");
        refused(400, "validation", "POST", "/api/roles", admin, "{\"code\":\"ROL-WRONG\",\"name\":\"x\",\"controls\":[\"no:such\"]}");
        done("DELETE", brief, admin, null);
        refused(404, "notFound", "GET", brief + "/controls", admin, null);
        refused(403, "forbidden", "GET", "/api/roles", token("acme", "ops"), null);
    }

    @Test
    void ac4WhatIsNotInThePackageCannotBeChosenAndComesBackWithIt() throws Exception {
        long id = open("roled", 9, null);
        String admin = token("roled", "admin");
        String system = systemToken("sysadmin");
        String operator = token("roled", "ops");
        String path = "/api/roles/" + role(admin, "OPERATOR") + "/controls";
        String without = "{\"name\":\"x\",\"maxUsers\":9,\"programs\":[],\"version\":0}";
        done("PUT", "/api/system/packages/" + id, system, without);

        var table = done("GET", path, admin, null);
        assertThat(table.path("controls").findValuesAsString("code")).doesNotContain("partner:read", "partner:write").contains("user:read");
        refused(403, "notInPackage", "POST", "/api/roles", admin, "{\"code\":\"ROL-SOLD\",\"name\":\"x\",\"controls\":[\"partner:read\"]}");
        refused(403, "notInPackage", "GET", "/api/partners", operator, null);
        assertThat(done("GET", "/api/context", operator, null).path("permissions")).isEmpty();

        // Rule 3: saved meanwhile by somebody who does not see them, and still there.
        done("PUT", path, admin, "{\"controls\":[\"activity:read\"],\"version\":%d}".formatted(table.path("role").path("version").asInt()));
        done("PUT", "/api/system/packages/" + id, system, without.replace("[]", "[\"MDM_CMP_PTN\"]").replace("\"version\":0", "\"version\":1"));
        assertThat(given(done("GET", path, admin, null))).containsExactly("partner:read", "partner:write", "activity:read");
        assertThat(call("GET", "/api/partners", operator, null).status()).isEqualTo(200);
    }

    /** Tenants, rule 5 */
    @Test
    void afterTheEndOfTheSubscriptionRolesAreReadOnly() throws Exception {
        open("rolelapsed", 9, LocalDate.now(ZoneId.of("America/Toronto")).minusDays(2));
        String admin = token("rolelapsed", "admin");
        long viewer = role(admin, "VIEWER");
        refused(403, "subscriptionReadOnly", "POST", "/api/roles", admin, "{\"code\":\"LATE\",\"name\":\"x\"}");
        refused(403, "subscriptionReadOnly", "PUT", "/api/roles/" + viewer + "/controls", admin, "{\"controls\":[],\"version\":0}");
        refused(403, "subscriptionReadOnly", "DELETE", "/api/roles/" + viewer, admin, null);
    }
}
