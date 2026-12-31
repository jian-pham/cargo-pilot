package cargopilot.backend.platform;

import static org.assertj.core.api.Assertions.assertThat;

import cargopilot.backend.common.tenancy.TenantContext;
import java.nio.file.Files;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import java.util.concurrent.CompletableFuture;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.simple.JdbcClient;
import tools.jackson.databind.JsonNode;

/** The calls for users. AC and rule numbers: app-document/01-business/users-and-offices.md, unless a name says otherwise. */
class UsersTest extends CompanyTest {
    /** The tests of all classes add users to this company, by now more than its package allows. */
    @BeforeEach
    void acmeHasRoom() throws Exception {
        String system = systemToken("sysadmin");
        var pack = done("GET", "/api/system/packages?q=PROFESSIONAL", system, null).get(0);
        if (pack.path("maxUsers").asInt() < 500) {
            done("PUT", "/api/system/packages/" + pack.path("id").asLong(), system, "{\"name\":%s,\"maxUsers\":500,\"programs\":%s,\"version\":%s}"
                    .formatted(pack.path("name"), pack.path("programs"), pack.path("version")));
        }
    }

    private static final String NEW = "{\"loginId\":\"%s\",\"displayName\":\"Nora New\",\"email\":\"nora@example.com\",\"office\":\"%s\",\"roles\":[%s],\"language\":\"en\"}";

    @Autowired
    JdbcClient jdbc;

    private JsonNode add(String token, String login, String roles) throws Exception {
        return done("POST", "/api/users", token, NEW.formatted(login, "MAIN", roles));
    }

    /** The user as the list shows it. */
    private JsonNode user(String token, String login) throws Exception {
        for (JsonNode user : done("GET", "/api/users?q=" + login, token, null)) {
            if (user.path("loginId").asString().equals(login)) {
                return user;
            }
        }
        throw new AssertionError("no user " + login);
    }

    private static String change(JsonNode user, String office, String roles, boolean active) {
        return "{\"displayName\":\"%s\",\"email\":%s,\"office\":\"%s\",\"roles\":[%s],\"language\":\"vi\",\"active\":%s,\"version\":%d}"
                .formatted(user.path("displayName").asString(), user.path("email"), office, roles, active, user.path("version").asInt());
    }

    private static String secret(JsonNode answer, String tenant) {
        String start = "http://localhost:3000/password#" + tenant + ".";
        assertThat(answer.path("link").asString()).startsWith(start);
        return answer.path("link").asString().substring(start.length());
    }

    private int choose(String tenant, String secret, String password) throws Exception {
        return call("POST", "/api/auth/password-link", null, "{\"tenant\":\"%s\",\"token\":\"%s\",\"password\":\"%s\"}".formatted(tenant, secret, password)).status();
    }

    @Test
    void ac1ANewUserChoosesAPasswordAndSeesTheMenuOfTheRole() throws Exception {
        String admin = token("acme", "admin");
        var made = add(admin, "usr-nora", "\"VIEWER\",\"ACCOUNTANT\"");
        assertThat(made.path("user").path("roles").findValuesAsString("code")).containsExactly("ACCOUNTANT", "VIEWER");
        assertThat(made.path("user").path("office").path("code").asString()).isEqualTo("MAIN");
        String secret = secret(made, "acme");
        assertThat(tryLogin("acme", "usr-nora", "a good password").status()).isEqualTo(401);
        assertThat(choose("globex", secret, "a good password")).isEqualTo(401);
        assertThat(choose("acme", secret, "a good password")).isEqualTo(204);
        assertThat(choose("acme", secret, "another password")).isEqualTo(401);

        var session = tryLogin("acme", "usr-nora", "a good password").body().path("data");
        String nora = session.path("accessToken").asString();
        assertThat(done("GET", "/api/context", nora, null).path("programs").findValuesAsString("url")).containsExactly("partners", "locations");
        refused(403, "forbidden", "GET", "/api/users", nora, null);

        // Rule 4: a new link ends the sessions, and works in place of the old one.
        var again = done("POST", "/api/users/" + made.path("user").path("id").asLong() + "/password-link", admin, null);
        refused(401, "badRefreshToken", "POST", "/api/auth/refresh", null, "{\"tenant\":\"acme\",\"refreshToken\":\"%s\"}".formatted(session.path("refreshToken").asString()));
        assertThat(choose("acme", secret(again, "acme"), "a second password")).isEqualTo(204);

        // AC-8
        String shown = done("GET", "/api/users?q=usr-nora", admin, null).toString() + done("GET", "/api/users/" + made.path("user").path("id").asLong(), admin, null)
                + done("GET", "/api/users/" + made.path("user").path("id").asLong() + "/history", admin, null);
        String kept = TenantContext.call("acme", () -> jdbc.sql("""
                select string_agg(t, ' ') from (select c::text t from common.change_log c union all select a::text from common.activity_log a) x""").query(String.class).single());
        for (String place : List.of(shown, kept, Files.readString(LOG))) {
            assertThat(place.contains(secret) || place.contains(secret(again, "acme")) || place.contains("a good password") || place.contains("a second password")).isFalse();
        }
        assertThat(shown).doesNotContain("password", "Hash", "link");
    }

    @Test
    void ac3MakingSomebodyInactiveEndsTheirSessionsAtOnce() throws Exception {
        String admin = token("acme", "admin");
        var made = add(admin, "usr-left", "\"VIEWER\"");
        assertThat(choose("acme", secret(made, "acme"), "a good password")).isEqualTo(204);
        var session = tryLogin("acme", "usr-left", "a good password").body().path("data");
        String token = session.path("accessToken").asString();
        assertThat(call("GET", "/api/partners", token, null).status()).isEqualTo(200);

        String path = "/api/users/" + made.path("user").path("id").asLong();
        assertThat(done("PUT", path, admin, change(user(admin, "usr-left"), "MAIN", "\"VIEWER\"", false)).path("active").asBoolean()).isFalse();
        refused(401, "unauthenticated", "GET", "/api/partners", token, null);
        refused(401, "badRefreshToken", "POST", "/api/auth/refresh", null, "{\"tenant\":\"acme\",\"refreshToken\":\"%s\"}".formatted(session.path("refreshToken").asString()));
        assertThat(tryLogin("acme", "usr-left", "a good password").status()).isEqualTo(401);
        assertThat(TenantContext.call("acme", () -> jdbc.sql("select bool_and(revoked) from platform.refresh_token t join platform.app_user u on u.id = t.user_id where u.login_id = 'usr-left'")
                .query(Boolean.class).single())).isTrue();
        refused(409, "userInactive", "POST", path + "/password-link", admin, null);

        done("PUT", path, admin, change(user(admin, "usr-left"), "MAIN", "\"VIEWER\"", true));
        assertThat(tryLogin("acme", "usr-left", "a good password").status()).isEqualTo(200);
        // The old session stays over for whoever kept its refresh token.
        refused(401, "badRefreshToken", "POST", "/api/auth/refresh", null, "{\"tenant\":\"acme\",\"refreshToken\":\"%s\"}".formatted(session.path("refreshToken").asString()));
    }

    /** Rule 11 */
    @Test
    void aChangeIsRecordedWithBothValues() throws Exception {
        String admin = token("acme", "admin");
        var made = add(admin, "usr-logged", "\"VIEWER\"").path("user");
        done("PUT", "/api/users/" + made.path("id").asLong(), admin, change(made, "YYZ", "\"OPERATOR\"", true));
        String row = TenantContext.call("acme", () -> jdbc.sql("select login_id || ' ' || changes::text from common.change_log where record_code = 'usr-logged' order by id desc limit 1")
                .query(String.class).single());
        assertThat(row).startsWith("admin ").contains("\"roles\": [[\"VIEWER\"], [\"OPERATOR\"]]", "\"officeCode\": [\"MAIN\", \"YYZ\"]", "\"language\": [\"en\", \"vi\"]");
        refused(409, "staleVersion", "PUT", "/api/users/" + made.path("id").asLong(), admin, change(made, "MAIN", "\"VIEWER\"", true));
    }

    @Test
    void oneCompanyNeverReachesTheUsersOfAnother() throws Exception {
        String admin = token("acme", "admin");
        String globex = token("globex", "admin");
        // A number that globex cannot have: its own users are few.
        TenantContext.call("acme", () -> jdbc.sql("alter table platform.app_user alter column id restart with 900000").update());
        var made = add(admin, "usr-acme", "\"VIEWER\"").path("user");
        String path = "/api/users/" + made.path("id").asLong();
        assertThat(done("GET", "/api/users?q=usr-acme", globex, null)).isEmpty();
        refused(404, "notFound", "GET", path, globex, null);
        refused(404, "notFound", "PUT", path, globex, change(made, "MAIN", "\"VIEWER\"", false));
        refused(404, "notFound", "POST", path + "/password-link", globex, null);
        assertThat(user(admin, "usr-acme").path("active").asBoolean()).isTrue();
    }

    /** Roles AC-8, and AC-7 here */
    @Test
    void rolesAc8NobodyGivesAUserARightTheyDoNotHave() throws Exception {
        String admin = token("acme", "admin");
        var viewer = add(admin, "usr-small", "\"VIEWER\"").path("user");
        String path = "/api/users/" + viewer.path("id").asLong();
        String helper = userWith("acme", "usr-helper", "UTC", "user:read", "user:write", "user:password-link", "partner:read", "location:read");

        refused(409, "notYoursToGive", "POST", "/api/users", helper, NEW.formatted("usr-big", "MAIN", "\"ADMIN\""));
        refused(409, "notYoursToGive", "PUT", path, helper, change(viewer, "MAIN", "\"VIEWER\",\"OPERATOR\"", true));
        refused(409, "notYoursToGive", "PUT", "/api/users/" + user(admin, "usr-helper").path("id").asLong(), helper,
                change(user(admin, "usr-helper"), "MAIN", "\"ADMIN\"", true).replace("\"email\":null", "\"email\":\"h@example.com\""));
        // Whoever holds the link of an administrator is one.
        refused(409, "notYoursToGive", "POST", "/api/users/" + user(admin, "ops").path("id").asLong() + "/password-link", helper, null);
        refused(409, "notYoursToGive", "POST", "/api/users/" + user(admin, "admin").path("id").asLong() + "/password-link", helper, null);
        add(helper, "usr-equal", "\"VIEWER\"");
        done("POST", path + "/password-link", helper, null);

        // Somebody inactive with more rights does not come back by the hand of somebody with fewer.
        var strong = add(admin, "usr-strong", "\"OPERATOR\"").path("user");
        String strongPath = "/api/users/" + strong.path("id").asLong();
        done("PUT", strongPath, helper, change(user(admin, "usr-strong"), "MAIN", "\"OPERATOR\"", false));
        refused(409, "notYoursToGive", "PUT", strongPath, helper, change(user(admin, "usr-strong"), "MAIN", "\"OPERATOR\"", true));

        String reader = userWith("acme", "usr-reader", "UTC", "user:read");
        refused(403, "forbidden", "POST", "/api/users", reader, NEW.formatted("usr-no", "MAIN", "\"VIEWER\""));
        refused(403, "forbidden", "PUT", path, reader, change(viewer, "MAIN", "\"VIEWER\"", false));
        refused(403, "forbidden", "POST", path + "/password-link", reader, null);
    }

    @Test
    void aUserNeedsARealOfficeARoleAndAnAddress() throws Exception {
        String admin = token("acme", "admin");
        TenantContext.call("acme", () -> jdbc.sql("insert into platform.office (code, name, time_zone, active) values ('SHUT', 'x', 'UTC', false) on conflict do nothing").update());
        for (String office : List.of("SHUT", "NOWHERE")) {
            refused(400, "validation", "POST", "/api/users", admin, NEW.formatted("usr-wrong", office, "\"VIEWER\""));
        }
        refused(400, "validation", "POST", "/api/users", admin, NEW.formatted("usr-wrong", "MAIN", ""));
        refused(400, "validation", "POST", "/api/users", admin, NEW.formatted("usr-wrong", "MAIN", "\"NO-ROLE\""));
        refused(400, "validation", "POST", "/api/users", admin, NEW.formatted("usr wrong", "MAIN", "\"VIEWER\""));
        refused(400, "validation", "POST", "/api/users", admin, NEW.formatted("usr-wrong", "MAIN", "\"VIEWER\"").replace("nora@example.com", " "));
        refused(409, "conflict", "POST", "/api/users", admin, NEW.formatted("viewer", "MAIN", "\"VIEWER\""));
        var viewer = user(admin, "viewer");
        assertThat(viewer.path("email").isNull()).as("from before there were addresses").isTrue();
        refused(400, "validation", "PUT", "/api/users/" + viewer.path("id").asLong(), admin, change(viewer, "SGN", "\"VIEWER\"", true));
    }

    /** AC-6, and tenants AC-9 */
    @Test
    void ac6AndTenantsAc9ThePackageLimitsTheActiveUsers() throws Exception {
        // The sample has four users.
        open("peopled", 5, null);
        String admin = token("peopled", "admin");
        // Two at once for the last place.
        var both = List.of("usr-five", "usr-six").stream().map(login -> CompletableFuture.supplyAsync(() -> {
            try {
                return call("POST", "/api/users", admin, NEW.formatted(login, "MAIN", "\"VIEWER\"")).status();
            } catch (Exception e) {
                throw new IllegalStateException(e);
            }
        })).toList();
        assertThat(both.stream().map(CompletableFuture::join)).containsExactlyInAnyOrder(201, 409);
        var full = call("POST", "/api/users", admin, NEW.formatted("usr-seven", "MAIN", "\"VIEWER\""));
        assertThat(full.body().path("code").asString()).isEqualTo("userLimitReached");
        assertThat(full.body().path("message").asString()).contains(" 5 ");

        var ops = user(admin, "ops");
        String path = "/api/users/" + ops.path("id").asLong();
        done("PUT", path, admin, change(ops, "YYZ", "\"OPERATOR\"", false));
        add(admin, "usr-seven", "\"VIEWER\"");
        refused(409, "userLimitReached", "PUT", path, admin, change(user(admin, "ops"), "YYZ", "\"OPERATOR\"", true).replace("\"email\":null", "\"email\":\"o@example.com\""));
        // Others are still changed when the company is full.
        done("PUT", "/api/users/" + user(admin, "usr-seven").path("id").asLong(), admin, change(user(admin, "usr-seven"), "MAIN", "\"OPERATOR\"", true));
    }

    /** Roles AC-7 */
    @Test
    void rolesAc7TheLastAdministratorStays() throws Exception {
        open("lastone", 9, null);
        String admin = token("lastone", "admin");
        var first = user(admin, "admin");
        String path = "/api/users/" + first.path("id").asLong();
        String mail = "\"email\":\"a@example.com\"";
        refused(409, "lastAdministrator", "PUT", path, admin, change(first, "SGN", "\"ADMIN\"", false));
        refused(409, "lastAdministrator", "PUT", path, admin, change(first, "SGN", "\"VIEWER\"", true).replace("\"email\":null", mail));

        var second = add(admin, "usr-second", "\"ADMIN\",\"VIEWER\"").path("user");
        // Each removes the other at the same moment: one of them must stay.
        String other = tokenFor("lastone", "usr-second");
        var both = List.of(
                atOnce("/api/users/" + second.path("id").asLong(), admin, change(second, "MAIN", "\"VIEWER\"", true)),
                atOnce(path, other, change(first, "SGN", "\"VIEWER\"", true).replace("\"email\":null", mail)));
        assertThat(both.stream().map(CompletableFuture::join)).contains(200).doesNotContain(500);
        assertThat(TenantContext.call("lastone", () -> jdbc.sql("""
                select count(*) from platform.user_role l join platform.role r on r.id = l.role_id join platform.app_user u on u.id = l.user_id
                where r.code = 'ADMIN' and u.active""").query(Integer.class).single())).isEqualTo(1);
    }

    private CompletableFuture<Integer> atOnce(String path, String token, String body) {
        return CompletableFuture.supplyAsync(() -> {
            try {
                return call("PUT", path, token, body).status();
            } catch (Exception e) {
                throw new IllegalStateException(e);
            }
        });
    }

    /** Rule 9 */
    @Test
    void afterTheEndOfTheSubscriptionOnlyLeavingAndPasswordsWork() throws Exception {
        open("userlapsed", 9, LocalDate.now(ZoneId.of("America/Toronto")).minusDays(2));
        String admin = token("userlapsed", "admin");
        var viewer = user(admin, "viewer");
        String path = "/api/users/" + viewer.path("id").asLong();
        refused(403, "subscriptionReadOnly", "POST", "/api/users", admin, NEW.formatted("usr-late", "MAIN", "\"VIEWER\""));
        refused(403, "subscriptionReadOnly", "PUT", path, admin, change(viewer, "MAIN", "\"VIEWER\"", true).replace("\"email\":null", "\"email\":\"v@example.com\""));
        assertThat(choose("userlapsed", secret(done("POST", path + "/password-link", admin, null), "userlapsed"), "a good password")).isEqualTo(204);
        done("PUT", path, admin, change(user(admin, "viewer"), "SGN", "\"VIEWER\"", false));
        assertThat(tryLogin("userlapsed", "viewer", "a good password").status()).isEqualTo(401);
    }
}
