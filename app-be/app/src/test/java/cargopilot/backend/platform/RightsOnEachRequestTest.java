package cargopilot.backend.platform;

import static org.assertj.core.api.Assertions.assertThat;

import cargopilot.backend.RunningApplication;
import cargopilot.backend.common.tenancy.TenantContext;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.simple.JdbcClient;
import tools.jackson.databind.JsonNode;

/** The token says who, the company's database says what they may do now. AC numbers: roles-and-permissions.md, or users-and-offices.md where it says so. */
class RightsOnEachRequestTest extends RunningApplication {
    private static final String PARTNER = "{\"code\":\"%s\",\"name\":\"x\",\"active\":true,\"version\":0}";

    @Autowired
    JdbcClient jdbc;

    private void sql(String statement) {
        assertThat(TenantContext.call("acme", () -> jdbc.sql(statement).update())).isPositive();
    }

    private int save(String token, String code) throws Exception {
        return call("POST", "/api/partners", token, PARTNER.formatted(code)).status();
    }

    private JsonNode context(String token) throws Exception {
        var reply = call("GET", "/api/context", token, null);
        assertThat(reply.status()).isEqualTo(200);
        return reply.body().path("data");
    }

    @Test
    void ac3ARightTakenAwayIsGoneAtTheNextRequest() throws Exception {
        String token = userWith("acme", "rights-gone", "UTC", "partner:read", "partner:write");
        assertThat(save(token, "RGT-ONE")).isEqualTo(201);
        sql("delete from platform.role_permission where role_code = 'rights-gone' and permission = 'partner:write'");
        assertThat(save(token, "RGT-TWO")).isEqualTo(403);
        assertThat(context(token).path("permissions").toString()).isEqualTo("[\"partner:read\"]");
        sql("insert into platform.role_permission values ('rights-gone', 'partner:write')");
        assertThat(save(token, "RGT-TWO")).isEqualTo(201);
    }

    @Test
    void ac2TheRightsOfSeveralRolesAreAddedTogether() throws Exception {
        String token = userWith("acme", "rights-both", "UTC", "partner:read", "activity:read");
        assertThat(save(token, "RGT-BOTH")).isEqualTo(403);
        sql("insert into platform.user_role select u.id, r.id from platform.app_user u, platform.role r where u.login_id = 'rights-both' and r.code = 'OPERATOR'");
        assertThat(save(token, "RGT-BOTH")).isEqualTo(201);
        assertThat(call("GET", "/api/activities", token, null).status()).isEqualTo(200);
        // What both roles have is there once.
        assertThat(context(token).path("permissions").toString()).isEqualTo("[\"activity:read\",\"location:read\",\"location:write\",\"partner:read\",\"partner:write\"]");
    }

    @Test
    void ac9EachScreenHasTheControlsOfTheUserAndNoOthers() throws Exception {
        var reader = context(userWith("acme", "rights-look", "UTC", "partner:read")).path("programs");
        assertThat(reader).hasSize(1);
        assertThat(reader.get(0).path("controls").toString()).isEqualTo("[{\"code\":\"partner:read\",\"name\":\"Open\"}]");
        var programs = context(token("acme", "admin")).path("programs");
        assertThat(programs).extracting(program -> program.path("code").asString() + " " + program.path("controls").findValuesAsString("code"))
                .contains("MDM_CMP_PTN [partner:read, partner:write]", "ADM_LOG_ACT [activity:read]", "ADM_ORG_OFC [office:read, office:write]",
                        "ADM_ORG_USR [user:read, user:write, user:password-link]", "ADM_ORG_ROL [role:read, role:write]");
        // Screens that are not built have no control. Only a role of the system sees them: the reader above does not.
        assertThat(programs).extracting(program -> program.path("code").asString() + " " + program.path("controls")).contains("OCE_MST_OEM []");
    }

    @Test
    void aTokenGivesNoRightByItself() throws Exception {
        userWith("acme", "rights-claim", "UTC", "partner:read");
        String claims = tokenFor("acme", "rights-claim", "partner:write", "user:write");
        assertThat(save(claims, "RGT-CLAIM")).isEqualTo(403);
        assertThat(context(claims).path("permissions").toString()).isEqualTo("[\"partner:read\"]");
        // A user without any role is signed in and may do nothing.
        sql("delete from platform.user_role where user_id = (select id from platform.app_user where login_id = 'rights-claim')");
        assertThat(context(claims).path("programs").isEmpty() && context(claims).path("permissions").isEmpty()).isTrue();
        // The same login in another company is somebody else.
        assertThat(call("GET", "/api/context", tokenFor("globex", "rights-claim"), null).body().path("code").asString()).isEqualTo("unauthenticated");
    }

    /** Users AC-3. Also when the gateway did not hear of it. */
    @Test
    void usersAc3AnInactiveUserIsRefusedAtTheNextRequest() throws Exception {
        String token = userWith("acme", "rights-left", "UTC", "partner:read");
        assertThat(call("GET", "/api/partners", token, null).status()).isEqualTo(200);
        sql("update platform.app_user set active = false where login_id = 'rights-left'");
        for (String path : new String[] {"/api/partners", "/api/context"}) {
            var reply = call("GET", path, token, null);
            assertThat(reply.status()).isEqualTo(401);
            assertThat(reply.body().path("code").asString()).isEqualTo("unauthenticated");
        }
    }

    /** Users, rule 10, and AC-2 */
    @Test
    void usersAc2AMoveToAnotherOfficeChangesTheClockAtTheNextRequest() throws Exception {
        String token = userWith("acme", "rights-move", "America/Toronto", "partner:read");
        String path = "/api/partners/" + call("GET", "/api/partners?q=SEALINE", token, null).body().path("data").get(0).path("id").asLong();
        var toronto = call("GET", path, token, null).body().path("data").path("createdAt");
        assertThat(toronto.path("zone").asString()).isEqualTo("America/Toronto");
        userWith("acme", "rights-move", "America/Vancouver", "partner:read");
        var vancouver = call("GET", path, token, null).body().path("data").path("createdAt");
        assertThat(vancouver.path("zone").asString()).isEqualTo("America/Vancouver");
        assertThat(vancouver.path("epoch")).isEqualTo(toronto.path("epoch"));
        assertThat(context(token).path("office").path("timeZone").asString()).isEqualTo("America/Vancouver");
    }
}
