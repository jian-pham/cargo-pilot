package cargopilot.backend.platform;

import static org.assertj.core.api.Assertions.assertThat;

import cargopilot.backend.common.tenancy.TenantContext;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import java.util.concurrent.CompletableFuture;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.simple.JdbcClient;
import tools.jackson.databind.JsonNode;

/** The calls for offices. AC and rule numbers: app-document/01-business/users-and-offices.md. */
class OfficesTest extends CompanyTest {
    private static final String NEW = "{\"code\":\"%s\",\"name\":\" Vancouver \",\"timeZone\":\"%s\"}";
    private static final String CHANGE = "{\"name\":\"%s\",\"timeZone\":\"%s\",\"active\":%s,\"version\":%d}";
    private static final String USER = "{\"loginId\":\"%s\",\"displayName\":\"x\",\"email\":\"x@example.com\",\"office\":\"%s\",\"roles\":[\"VIEWER\"],\"language\":\"en\"}";

    @Autowired
    JdbcClient jdbc;

    private JsonNode add(String token, String code) throws Exception {
        return done("POST", "/api/offices", token, NEW.formatted(code, "America/Vancouver"));
    }

    private static String path(JsonNode office) {
        return "/api/offices/" + office.path("id").asLong();
    }

    @Test
    void anOfficeIsAddedChangedAndRecorded() throws Exception {
        String admin = token("acme", "admin");
        var made = add(admin, "OFC-YVR");
        assertThat(made.path("name").asString()).isEqualTo("Vancouver");
        assertThat(made.path("active").asBoolean()).isTrue();
        assertThat(made.path("activeUsers").asLong()).isZero();
        refused(409, "conflict", "POST", "/api/offices", admin, NEW.formatted("OFC-YVR", "America/Vancouver"));

        var changed = done("PUT", path(made), admin, CHANGE.formatted("Vancouver Port", "America/Whitehorse", true, made.path("version").asInt()));
        assertThat(changed.path("timeZone").asString()).isEqualTo("America/Whitehorse");
        assertThat(done("GET", path(made), admin, null)).isEqualTo(changed);
        assertThat(done("GET", "/api/offices?q=ofc-y", admin, null)).containsExactly(changed);
        refused(409, "staleVersion", "PUT", path(made), admin, CHANGE.formatted("x", "America/Vancouver", true, made.path("version").asInt()));
        refused(404, "notFound", "GET", "/api/offices/99999999", admin, null);

        var lines = done("GET", path(made) + "/history", admin, null);
        assertThat(lines.findValuesAsString("action")).containsExactly("UPDATE", "CREATE");
        refused(404, "notFound", "GET", "/api/offices/99999999/history", admin, null);

        String row = TenantContext.call("acme", () -> jdbc.sql("select login_id || ' ' || changes::text from common.change_log where entity = 'Office' and record_code = 'OFC-YVR' order by id desc limit 1")
                .query(String.class).single());
        assertThat(row).as("rule 11").startsWith("admin ").contains("[\"Vancouver\", \"Vancouver Port\"]", "[\"America/Vancouver\", \"America/Whitehorse\"]");
    }

    /** AC-2 */
    @Test
    void ac2AChangedTimeZoneIsTheClockOfItsUsersAtTheNextRequest() throws Exception {
        String admin = token("acme", "admin");
        String user = userWith("acme", "ofc-clock", "America/Halifax", "partner:read");
        var office = done("GET", "/api/offices?q=" + done("GET", "/api/context", user, null).path("office").path("code").asString(), admin, null).get(0);
        done("PUT", path(office), admin, CHANGE.formatted("x", "America/Regina", true, office.path("version").asInt()));
        assertThat(done("GET", "/api/partners", user, null).get(0).path("createdAt").path("zone").asString()).isEqualTo("America/Regina");
    }

    @Test
    void ac4AnOfficeWithActiveUsersStaysActive() throws Exception {
        String admin = token("acme", "admin");
        var office = add(admin, "OFC-USED");
        var user = done("POST", "/api/users", admin, USER.formatted("ofc-user", "OFC-USED")).path("user");
        assertThat(done("GET", path(office), admin, null).path("activeUsers").asLong()).isEqualTo(1);
        String close = CHANGE.formatted("x", "America/Vancouver", false, office.path("version").asInt());
        var reply = call("PUT", path(office), admin, close);
        assertThat(reply.status()).isEqualTo(409);
        assertThat(reply.body().path("code").asString()).isEqualTo("officeInUse");
        assertThat(reply.body().path("message").asString()).contains("(1)");

        done("PUT", "/api/users/" + user.path("id").asLong(), admin,
                "{\"displayName\":\"x\",\"email\":\"x@example.com\",\"office\":\"MAIN\",\"roles\":[\"VIEWER\"],\"language\":\"en\",\"active\":true,\"version\":%d}".formatted(user.path("version").asInt()));
        assertThat(done("PUT", path(office), admin, close).path("active").asBoolean()).isFalse();
        refused(400, "validation", "POST", "/api/users", admin, USER.formatted("ofc-late", "OFC-USED"));
    }

    /** The tab "Users" of an office. */
    @Test
    void usersAreFoundByOffice() throws Exception {
        String admin = token("acme", "admin");
        add(admin, "OFC-LIST");
        done("POST", "/api/users", admin, USER.formatted("ofc-here", "OFC-LIST"));
        done("POST", "/api/users", admin, USER.formatted("ofc-elsewhere", "MAIN"));
        assertThat(done("GET", "/api/users?office=OFC-LIST", admin, null).findValuesAsString("loginId")).containsExactly("ofc-here");
        assertThat(done("GET", "/api/users?office=OFC-LIST&q=elsewhere", admin, null)).isEmpty();
        assertThat(done("GET", "/api/users?q=ofc-elsewhere", admin, null)).hasSize(1);
    }

    /** Somebody is added while the office is being closed: one of the two is refused. */
    @Test
    void ac4NobodyIsPutInAnOfficeThatIsBeingClosed() throws Exception {
        String admin = token("acme", "admin");
        for (int round = 0; round < 5; round++) {
            String code = "OFC-RACE" + round;
            var office = add(admin, code);
            var both = List.of(
                    atOnce("PUT", path(office), admin, CHANGE.formatted("x", "America/Vancouver", false, office.path("version").asInt())),
                    atOnce("POST", "/api/users", admin, USER.formatted("ofc-race" + round, code))).stream().map(CompletableFuture::join).toList();
            assertThat(both).isIn(List.of(200, 400), List.of(409, 201));
        }
    }

    private CompletableFuture<Integer> atOnce(String method, String path, String token, String body) {
        return CompletableFuture.supplyAsync(() -> {
            try {
                return call(method, path, token, body).status();
            } catch (Exception e) {
                throw new IllegalStateException(e);
            }
        });
    }

    @Test
    void ac5ATimeZoneIsThePlaceAndNotAnOffset() throws Exception {
        String admin = token("acme", "admin");
        for (String zone : List.of("-5", "-05:00", "UTC-5", "Etc/GMT+5", "Nowhere/City", " ")) {
            refused(400, "validation", "POST", "/api/offices", admin, NEW.formatted("OFC-ZONE", zone));
        }
        refused(400, "validation", "POST", "/api/offices", admin, NEW.formatted("small letters", "America/Vancouver"));
    }

    /** AC-7 for offices: whoever adds users needs the list, and no more. */
    @Test
    void ac7TheRightsToOffices() throws Exception {
        String admin = token("acme", "admin");
        String office = path(add(admin, "OFC-RIGHT"));
        String users = userWith("acme", "ofc-users", "UTC", "user:read", "user:write");
        assertThat(call("GET", "/api/offices", users, null).status()).isEqualTo(200);
        assertThat(call("GET", "/api/roles", users, null).status()).isEqualTo(200);
        assertThat(done("GET", "/api/user-limit", users, null).path("most").asInt()).isGreaterThanOrEqualTo(50);
        refused(403, "forbidden", "GET", office, users, null);
        refused(403, "forbidden", "GET", office + "/history", users, null);
        String reader = userWith("acme", "ofc-reader", "UTC", "office:read");
        assertThat(call("GET", office, reader, null).status()).isEqualTo(200);
        refused(403, "forbidden", "POST", "/api/offices", reader, NEW.formatted("OFC-NO", "America/Vancouver"));
        refused(403, "forbidden", "PUT", office, reader, CHANGE.formatted("x", "America/Vancouver", false, 0));
        refused(403, "forbidden", "GET", "/api/offices", token("acme", "ops"), null);
        refused(403, "forbidden", "GET", "/api/user-limit", reader, null);
        refused(404, "notFound", "GET", "/api/offices/99999999", token("globex", "admin"), null);
        assertThat(done("GET", "/api/offices?q=OFC-RIGHT", token("globex", "admin"), null)).isEmpty();
    }

    @Test
    void afterTheEndOfTheSubscriptionOfficesAreReadOnly() throws Exception {
        open("officelapsed", 9, LocalDate.now(ZoneId.of("America/Toronto")).minusDays(2));
        String admin = token("officelapsed", "admin");
        var main = done("GET", "/api/offices?q=MAIN", admin, null).get(0);
        refused(403, "subscriptionReadOnly", "POST", "/api/offices", admin, NEW.formatted("LATE", "America/Vancouver"));
        refused(403, "subscriptionReadOnly", "PUT", path(main), admin, CHANGE.formatted("x", "America/Vancouver", true, main.path("version").asInt()));
    }
}
