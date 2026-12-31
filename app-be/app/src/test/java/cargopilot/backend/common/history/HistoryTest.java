package cargopilot.backend.common.history;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import cargopilot.backend.RunningApplication;
import cargopilot.backend.common.security.CalledApis;
import cargopilot.backend.common.tenancy.TenantContext;
import cargopilot.backend.master.application.port.out.TradePartnerStore;
import cargopilot.backend.master.domain.model.TradePartner;
import cargopilot.backend.platform.application.port.out.RoleStore;
import jakarta.persistence.EntityManager;
import java.net.URI;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Instant;
import java.time.LocalDateTime;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.time.ZoneOffset;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import java.util.function.Consumer;
import java.util.function.Supplier;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.transaction.support.TransactionTemplate;
import tools.jackson.databind.JsonNode;

/** Who did what, and what changed: app-document/01-business/history.md. */
class HistoryTest extends RunningApplication {
    @Autowired
    JdbcClient jdbc;

    @Autowired
    TransactionTemplate tx;

    @Autowired
    TradePartnerStore partners;

    @Autowired
    RoleStore roles;

    @Autowired
    EntityManager entities;

    private static <T> T in(String tenant, Supplier<T> work) {
        return TenantContext.call(tenant, work);
    }

    private record Answer(int status, JsonNode body) {}

    /** A call with the header that our frontend sets. */
    private Answer from(String screen, String method, String path, String token, String body) throws Exception {
        var request = HttpRequest.newBuilder(URI.create("http://localhost:" + port + path)).header("Content-Type", "application/json")
                .header("Idempotency-Key", UUID.randomUUID().toString())
                .header("X-Screen", screen).header("Authorization", "Bearer " + token)
                .method(method, body == null ? HttpRequest.BodyPublishers.noBody() : HttpRequest.BodyPublishers.ofString(body));
        var response = http.send(request.build(), HttpResponse.BodyHandlers.ofString());
        return new Answer(response.statusCode(), json.readTree(response.body()));
    }

    private static String partner(String code, String address, int version) {
        return "{\"code\":\"%s\",\"name\":\"x\",\"address\":\"%s\",\"active\":true,\"version\":%d}".formatted(code, address, version);
    }

    private long create(String token, String code) throws Exception {
        var made = call("POST", "/api/partners", token, partner(code, "Old Street", 0));
        assertThat(made.status()).isEqualTo(201);
        return made.body().path("data").path("id").asLong();
    }

    private JsonNode historyOf(long id, String token) throws Exception {
        var reply = call("GET", "/api/partners/" + id + "/history", token, null);
        assertThat(reply.status()).isEqualTo(200);
        return reply.body().path("data");
    }

    /** The row of an action is written after its answer has left. */
    private JsonNode activities(String token, String query, int expected) throws Exception {
        JsonNode found = null;
        for (int i = 0; i < 60; i++) {
            var reply = call("GET", "/api/activities?" + query, token, null);
            assertThat(reply.status()).isEqualTo(200);
            found = reply.body().path("data");
            if (found.size() >= expected) {
                break;
            }
            Thread.sleep(50);
        }
        assertThat(found).hasSize(expected);
        return found;
    }

    private long lastActivity(String tenant) {
        return in(tenant, () -> jdbc.sql("select coalesce(max(id), 0) from common.activity_log").query(Long.class).single());
    }

    /** For a reader in another office or with other rights. There is one reader, so the last call decides what they may do. */
    private String tokenOf(String tenant, String zone, String... permissions) throws Exception {
        return userWith(tenant, "reader", zone, permissions);
    }

    /** AC-1, AC-4 */
    @Test
    void ac1AChangeShowsWhoWhenWhereAndBothValues() throws Exception {
        String admin = token("acme", "admin");
        long id = create(admin, "HIS-ONE");
        long before = System.currentTimeMillis();
        assertThat(from("MDM_CMP_PTN", "PUT", "/api/partners/" + id, admin, partner("HIS-ONE", "New Street", 0)).status()).isEqualTo(200);

        var history = historyOf(id, admin);
        assertThat(history).hasSize(2);
        var change = history.get(0);
        assertThat(change.path("loginId").asString()).isEqualTo("admin");
        assertThat(change.path("userName").asString()).isEqualTo("Administrator");
        assertThat(change.path("office").asString()).isEqualTo("SGN");
        assertThat(change.path("screen").asString()).isEqualTo("MDM_CMP_PTN");
        assertThat(change.path("apiMethod").asString()).isEqualTo("PUT");
        assertThat(change.path("apiPath").asString()).isEqualTo("/api/partners/{id}");
        assertThat(change.path("recordCode").asString()).isEqualTo("HIS-ONE");
        assertThat(change.path("action").asString()).isEqualTo("UPDATE");
        assertThat(change.path("traceId").asString()).matches("[0-9a-f]{32}");
        assertThat(change.path("at").path("epoch").asLong()).isBetween(before - 1000, System.currentTimeMillis() + 1000);
        // Only the field that changed, and none of the columns that the machine keeps.
        assertThat(change.path("changes").toString()).isEqualTo("[{\"field\":\"address\",\"before\":\"Old Street\",\"after\":\"New Street\"}]");
        // A new record shows no values: they are on the record.
        assertThat(history.get(1).path("action").asString()).isEqualTo("CREATE");
        assertThat(history.get(1).path("changes").isEmpty()).isTrue();
        assertThat(history.get(1).path("screen").isNull()).isTrue();

        // AC-4: saved again as it is. The action is there, a change is not.
        assertThat(call("PUT", "/api/partners/" + id, admin, partner("HIS-ONE", "New Street", 1)).status()).isEqualTo(200);
        assertThat(historyOf(id, admin)).hasSize(2);
        long all = lastActivity("acme");
        for (int i = 0; i < 60 && all == lastActivity("acme"); i++) {
            Thread.sleep(20);
        }
        assertThat(in("acme", () -> jdbc.sql("select count(*) from common.activity_log where record_id = ? and action = 'SAVE' and status < 400").param(id)
                .query(Long.class).single())).isEqualTo(3);
        assertThat(call("GET", "/api/partners/999999/history", admin, null).status()).isEqualTo(404);
    }

    /** AC-2 */
    @Test
    void ac2ARefusedSaveIsAnActionAndNoChange() throws Exception {
        String admin = token("acme", "admin");
        long id = create(admin, "HIS-REFUSED");
        call("PUT", "/api/partners/" + id, admin, partner("HIS-REFUSED", "First", 0));
        assertThat(from("MDM_CMP_PTN", "PUT", "/api/partners/" + id, admin, partner("HIS-REFUSED", "Second", 0)).status()).isEqualTo(409);
        assertThat(from("MDM_CMP_PTN", "PUT", "/api/partners/" + id, token("acme", "viewer"), partner("HIS-REFUSED", "Third", 1)).status()).isEqualTo(403);
        assertThat(historyOf(id, admin)).hasSize(2);

        var stale = activities(admin, "result=staleVersion&loginId=admin&screen=MDM_CMP_PTN", 1).get(0);
        assertThat(stale.path("recordId").asLong()).isEqualTo(id);
        assertThat(stale.path("status").asInt()).isEqualTo(409);
        assertThat(stale.path("action").asString()).isEqualTo("SAVE");
        assertThat(stale.path("screen").asString()).isEqualTo("MDM_CMP_PTN");
        assertThat(stale.path("durationMs").isNumber()).isTrue();
        assertThat(stale.path("clientIp").isNull()).as("kept for sign-ins only").isTrue();
        // Refused before any of our code ran, and still with everything.
        var forbidden = activities(admin, "result=forbidden&loginId=viewer&screen=MDM_CMP_PTN", 1).get(0);
        assertThat(forbidden.path("userName").asString()).isEqualTo("Vera Viewer");
        assertThat(forbidden.path("apiPath").asString()).isEqualTo("/api/partners/{id}");
        assertThat(activities(admin, "result=refused&loginId=viewer&screen=MDM_CMP_PTN", 1)).hasSize(1);
        assertThat(activities(admin, "result=done&loginId=viewer&screen=MDM_CMP_PTN", 0)).isEmpty();
    }

    /** AC-3 */
    @Test
    void ac3AChangeAndItsHistoryAreKeptTogetherOrNotAtAll() throws Exception {
        assertThatThrownBy(() -> in("globex", () -> tx.execute(status -> {
            var partner = new TradePartner();
            partner.setCode("HIS-UNDONE");
            partner.setName("x");
            partners.saveAndFlush(partner);
            throw new IllegalStateException("after the record was written");
        }))).hasMessage("after the record was written");
        assertThat(rows("HIS-UNDONE")).isZero();

        // And the other way round: a history that cannot be written takes the record with it.
        in("globex", () -> jdbc.sql("alter table common.change_log add constraint broken check (record_code <> 'HIS-BROKEN')").update());
        try {
            assertThat(call("POST", "/api/partners", token("globex", "admin"), partner("HIS-BROKEN", "x", 0)).status()).isGreaterThanOrEqualTo(400);
        } finally {
            in("globex", () -> jdbc.sql("alter table common.change_log drop constraint broken").update());
        }
        assertThat(rows("HIS-BROKEN")).isZero();
        assertThat(call("POST", "/api/partners", token("globex", "admin"), partner("HIS-BROKEN", "x", 0)).status()).isEqualTo(201);
        assertThat(rows("HIS-BROKEN")).isEqualTo(2);
    }

    private long rows(String code) {
        return in("globex", () -> jdbc.sql("select (select count(*) from master.trade_partner where code = :code) + (select count(*) from common.change_log where record_code = :code)")
                .param("code", code).query(Long.class).single());
    }

    /** AC-5 */
    @Test
    void ac5EachReaderSeesTheirOwnClock() throws Exception {
        long id = create(token("acme", "admin"), "HIS-CLOCK");
        var toronto = historyOf(id, token("acme", "ops")).get(0).path("at");
        // Without summer time. Two zones that both have it need not stay as far apart: Vancouver gave it up in 2026.
        var saigon = historyOf(id, tokenOf("acme", "Asia/Ho_Chi_Minh", "partner:read")).get(0).path("at");
        assertThat(toronto.path("epoch")).isEqualTo(saigon.path("epoch"));
        assertThat(toronto.path("zone").asString()).isEqualTo("America/Toronto");
        assertThat(saigon.path("zone").asString()).isEqualTo("Asia/Ho_Chi_Minh");
        var moment = Instant.ofEpochMilli(toronto.path("epoch").asLong());
        assertThat(OffsetDateTime.parse(saigon.path("local").asString()).toLocalDateTime()).isEqualTo(LocalDateTime.ofInstant(moment, ZoneOffset.ofHours(7)));
        assertThat(saigon.path("offset").asString()).isEqualTo("+07:00");
        assertThat(OffsetDateTime.parse(toronto.path("local").asString()).toLocalDateTime()).isEqualTo(LocalDateTime.ofInstant(moment, ZoneId.of("America/Toronto")));
    }

    /** AC-6 */
    @Test
    void ac6NoSecretIsInTheHistory() throws Exception {
        // Somebody of their own, because other tests sign in with the others.
        in("globex", () -> jdbc.sql("""
                with added as (insert into platform.app_user (login_id, display_name) values ('his-user', 'x') returning id)
                insert into platform.user_role (user_id, role_id) select added.id, r.id from added, platform.role r where r.code = 'ADMIN'""").update());
        String made = call("POST", "/api/system/tenants/globex/first-administrator", systemToken("root"), "{\"loginId\":\"his-user\",\"displayName\":\"x\",\"email\":\"x@y.example\"}")
                .body().path("data").path("link").asString();
        String secret = made.substring(made.indexOf('.', made.indexOf('#')) + 1);
        assertThat(secret).hasSize(43);
        // Other classes spend bad links in this company too, and nothing says which class runs first.
        long before = lastActivity("globex");
        String choice = "{\"tenant\":\"globex\",\"token\":\"%s\",\"password\":\"%s\"}";
        assertThat(call("POST", "/api/auth/password-link", null, choice.formatted("wrong-" + secret, "a brand new password")).status()).isEqualTo(401);
        assertThat(call("POST", "/api/auth/password-link", null, choice.formatted(secret, "a brand new password")).status()).isEqualTo(204);
        var session = tryLogin("globex", "his-user", "a brand new password").body().path("data");
        String access = session.path("accessToken").asString();
        String refresh = session.path("refreshToken").asString();
        assertThat(tryLogin("globex", "his-user", "a mistyped password").status()).isEqualTo(401);
        assertThat(tryLogin("globex", "my password by mistake", "x").status()).isEqualTo(401);
        String stored = in("globex", () -> jdbc.sql("select password_hash from platform.app_user where login_id = 'his-user'").query(String.class).single());

        var chosen = activities(access, "action=CHOOSE_PASSWORD&result=done&loginId=his-user", 1).get(0);
        assertThat(chosen.path("clientIp").isNull()).isTrue();
        for (int i = 0; i < 60 && badLinksAfter(before).isEmpty(); i++) {
            Thread.sleep(50);
        }
        assertThat(badLinksAfter(before)).as("recorded once, without a name").containsExactly("nobody");
        assertThat(activities(access, "action=SIGN_IN&result=badCredentials&loginId=his-user", 1).get(0).path("office").asString()).isNotEmpty();
        for (int i = 0; i < 60 && unknownSignIns() == 0; i++) {
            Thread.sleep(50);
        }
        assertThat(unknownSignIns()).as("recorded, without what was typed").isPositive();
        assertThat(in("globex", () -> jdbc.sql("select count(*) from common.activity_log where action = 'SIGN_IN' and client_ip is null").query(Long.class).single())).isZero();

        String everything = in("globex", () -> jdbc.sql("""
                select coalesce(string_agg(t, ' '), '') from (select c::text t from common.change_log c union all select a::text from common.activity_log a) x""")
                .query(String.class).single());
        assertThat(everything).contains("SIGN_IN").doesNotContain("a brand new password", "mistyped", "by mistake", secret, access, refresh, stored,
                "$2a$", "passwordHash", "linkHash", "tokenHash", "failedLogins", "RefreshToken");
        in("globex", () -> jdbc.sql("update platform.app_user set active = false where login_id = 'his-user'").update());
    }

    private List<String> badLinksAfter(long id) {
        return in("globex", () -> jdbc.sql("select coalesce(login_id, 'nobody') from common.activity_log where action = 'CHOOSE_PASSWORD' and error_code = 'badLink' and id > ?")
                .param(id).query(String.class).list());
    }

    private long unknownSignIns() {
        return in("globex", () -> jdbc.sql("select count(*) from common.activity_log where action = 'SIGN_IN' and login_id is null and error_code = 'badCredentials'")
                .query(Long.class).single());
    }

    /** Tenants, answer 5: the company sees that a system administrator can let somebody in. */
    @Test
    void aLinkMadeBySystemAdministratorsIsShownToTheCompany() throws Exception {
        assertThat(call("POST", "/api/system/tenants/acme/first-administrator", systemToken("helper"), "{\"loginId\":\"admin\",\"displayName\":\"x\",\"email\":\"x@y.example\"}").status()).isEqualTo(201);
        assertThat(call("POST", "/api/system/tenants/acme/first-administrator", systemToken("helper"), "{\"loginId\":\"ops\",\"displayName\":\"x\",\"email\":\"x@y.example\"}").status()).isEqualTo(409);
        var made = activities(token("acme", "admin"), "action=MAKE_LINK&loginId=helper", 1).get(0);
        assertThat(made.path("userName").asString()).isEqualTo("helper name");
        assertThat(made.path("entity").asString()).isEqualTo("AppUser");
        assertThat(made.path("recordCode").asString()).isEqualTo("admin");
        assertThat(made.path("apiPath").asString()).isEqualTo("/api/system/tenants/{code}/first-administrator");
        assertThat(made.path("office").isNull()).isTrue();
    }

    /** Does the work as a call of this user would, where no API exists yet. */
    private void as(String user, Consumer<EntityManager> work) {
        CurrentCall.open("PUT", new CalledApis.Api("/api/test", null, false, null, null));
        CurrentCall.isMadeBy("acme", user, user + " name", "SGN");
        try {
            in("acme", () -> tx.execute(status -> {
                work.accept(entities);
                return null;
            }));
        } finally {
            CurrentCall.close();
        }
    }

    private JsonNode lastChange(String code) {
        String row = in("acme", () -> jdbc.sql("""
                select json_build_object('entity', entity, 'loginId', login_id, 'action', action, 'changes', changes)::text
                from common.change_log where record_code = ? order by id desc limit 1""").param(code).query(String.class).single());
        return json.readTree(row);
    }

    /** AC-8 */
    @Test
    void ac8TakingARightNamesTheRoleTheRightAndWho() {
        in("acme", () -> jdbc.sql("insert into platform.role (code, name) values ('HIS_ROLE', 'x')").update());
        as("boss", manager -> roles.findForUpdate("HIS_ROLE").orElseThrow().getPermissions().addAll(List.of("partner:read", "partner:write", "user:read")));
        assertThat(lastChange("HIS_ROLE").path("changes").path("permissions").get(1)).hasSize(3);

        as("boss", manager -> {
            var rights = roles.findForUpdate("HIS_ROLE").orElseThrow().getPermissions();
            rights.remove("partner:write");
            manager.flush();
            // Taken and given back in one save: nothing happened to it.
            rights.remove("user:read");
            manager.flush();
            rights.add("user:read");
        });
        var taken = lastChange("HIS_ROLE");
        assertThat(taken.path("entity").asString()).isEqualTo("Role");
        assertThat(taken.path("loginId").asString()).isEqualTo("boss");
        assertThat(taken.path("changes").toString()).isEqualTo("{\"permissions\":[[\"partner:write\"],[]]}");

        // A set that takes the place of the old one says the same. Nobody may do so without having read the old one.
        as("boss", manager -> {
            var role = roles.findForUpdate("HIS_ROLE").orElseThrow();
            assertThat(role.getPermissions()).hasSize(2);
            ReflectionTestUtils.setField(role, "permissions", new HashSet<>(Set.of("partner:read", "role:read")));
        });
        assertThat(lastChange("HIS_ROLE").path("changes").toString()).isEqualTo("{\"permissions\":[[\"user:read\"],[\"role:read\"]]}");
        assertThatThrownBy(() -> as("boss", manager -> ReflectionTestUtils.setField(roles.findForUpdate("HIS_ROLE").orElseThrow(), "permissions", new HashSet<>(Set.of("role:write")))))
                .hasStackTraceContaining("do not replace it unread");

        // Deleting keeps all old values, also of a list that nobody had read.
        as("boss", manager -> manager.remove(roles.findForUpdate("HIS_ROLE").orElseThrow()));
        var gone = lastChange("HIS_ROLE");
        assertThat(gone.path("action").asString()).isEqualTo("DELETE");
        assertThat(gone.path("changes").path("name").toString()).isEqualTo("[\"x\",null]");
        assertThat(gone.path("changes").path("permissions").get(0)).hasSize(2);
    }

    @Test
    void whatIsMadeAndRemovedInOneTransactionLeavesNoTrace() {
        long before = in("acme", () -> jdbc.sql("select count(*) from common.change_log where record_code = 'HIS-BRIEF'").query(Long.class).single());
        as("boss", manager -> {
            var partner = new TradePartner();
            partner.setCode("HIS-BRIEF");
            partner.setName("x");
            manager.persist(partner);
            manager.flush();
            manager.remove(partner);
        });
        assertThat(in("acme", () -> jdbc.sql("select count(*) from common.change_log where record_code = 'HIS-BRIEF'").query(Long.class).single())).isEqualTo(before).isZero();
    }

    /** AC-9 */
    @Test
    void ac9OnlyWhoMayReadActionsGetsThem() throws Exception {
        for (String user : new String[] {"ops", "acc", "viewer"}) {
            String token = token("acme", user);
            assertThat(call("GET", "/api/activities", token, null).status()).isEqualTo(403);
            assertThat(call("GET", "/api/activities/1", token, null).status()).isEqualTo(403);
        }
        assertThat(call("GET", "/api/activities", token("acme", "admin"), null).status()).isEqualTo(200);
        assertThat(call("GET", "/api/partners/1/history", tokenOf("acme", "UTC", "activity:read"), null).status()).isEqualTo(403);
    }

    /** AC-10 */
    @Test
    void ac10ACallWithoutOurScreensHasItsApiAndNoScreen() throws Exception {
        String admin = token("acme", "admin");
        String reader = tokenOf("acme", "UTC", "partner:write", "partner:read");
        assertThat(from("NO_SUCH_SCREEN", "POST", "/api/partners", reader, partner("HIS-API", "x", 0)).status()).isEqualTo(201);
        assertThat(from("x".repeat(500), "POST", "/api/partners", reader, partner("HIS-API", "x", 0)).status()).isEqualTo(409);
        var found = activities(admin, "loginId=reader&action=SAVE", 2);
        assertThat(found).allSatisfy(row -> {
            assertThat(row.path("screen").isNull()).isTrue();
            assertThat(row.path("apiMethod").asString() + " " + row.path("apiPath").asString()).isEqualTo("POST /api/partners");
        });
        assertThat(found.get(0).path("errorCode").asString()).isEqualTo("conflict");
        // The record of a call that made one, and what it changed.
        assertThat(found.get(1).path("recordCode").asString()).isEqualTo("HIS-API");
        assertThat(found.get(1).path("entity").asString()).isEqualTo("TradePartner");
        var detail = call("GET", "/api/activities/" + found.get(1).path("id").asLong(), admin, null).body().path("data");
        assertThat(detail.path("activity").path("id")).isEqualTo(found.get(1).path("id"));
        assertThat(detail.path("changes")).singleElement().satisfies(change -> assertThat(change.path("action").asString()).isEqualTo("CREATE"));
        assertThat(call("GET", "/api/activities/999999999", admin, null).status()).isEqualTo(404);
        // Reading is not recorded, nor is an address that nobody named. Taking a file out is, and other tests here do that.
        assertThat(in("acme", () -> jdbc.sql("select count(*) from common.activity_log where api_method = 'GET' and action <> 'EXPORT'").query(Long.class).single())).isZero();
    }

    /** AC-11 */
    @Test
    void ac11OneCompanyNeverSeesTheHistoryOfAnother() throws Exception {
        long id = create(token("acme", "admin"), "HIS-ACME");
        String globex = tokenOf("globex", "UTC", "partner:read", "activity:read");
        assertThat(call("GET", "/api/partners/" + id + "/history", globex, null).body().toString()).doesNotContain("HIS-ACME");
        assertThat(call("GET", "/api/activities?size=200", globex, null).body().toString()).doesNotContain("HIS-ACME");
    }

    /** Rule 9, ADR 0014: on the day the clocks change in Toronto a day has 23 hours. */
    @Test
    void aDayIsFromMidnightToMidnightInTheOfficeOfTheReader() throws Exception {
        in("acme", () -> {
            for (String at : new String[] {"2026-03-08T04:59:59.999Z", "2026-03-08T05:00:00Z", "2026-03-09T03:59:59.999Z", "2026-03-09T04:00:00Z"}) {
                jdbc.sql("insert into common.activity_log (at, login_id, action) values (?::timestamptz, 'day', 'SAVE')").param(at).update();
            }
            return null;
        });
        String reader = tokenOf("acme", "America/Toronto", "activity:read");
        assertThat(activities(reader, "loginId=day&from=2026-03-08&to=2026-03-08", 2)).extracting(row -> row.path("at").path("local").asString())
                .containsExactly("2026-03-08T23:59:59.999-04:00", "2026-03-08T00:00:00-05:00");
        assertThat(activities(reader, "loginId=day&from=2026-03-09", 1)).hasSize(1);
        assertThat(activities(reader, "loginId=day&to=2026-03-07", 1)).hasSize(1);
        for (String wrong : new String[] {"from=yesterday", "to=%2B999999999-12-31", "action=DANCE", "loginId=%00", "page=-1"}) {
            assertThat(call("GET", "/api/activities?" + wrong, reader, null).status()).as(wrong).isEqualTo(400);
        }
    }

    private List<String> months(String table) {
        return in("globex", () -> jdbc.sql("select c.relname from pg_inherits i join pg_class c on c.oid = i.inhrelid where i.inhparent = ?::regclass order by 1")
                .param("common." + table).query(String.class).list());
    }

    @Test
    void aMissingMonthRefusesNothingAndOldActionsGo() {
        String thisMonth = in("globex", () -> jdbc.sql("select to_char(now() at time zone 'UTC', 'YYYY_MM')").query(String.class).single());
        assertThat(months("change_log")).contains("change_log_other", "change_log_" + thisMonth).hasSizeGreaterThanOrEqualTo(5);
        assertThat(months("activity_log")).contains("activity_log_other", "activity_log_" + thisMonth).hasSizeGreaterThanOrEqualTo(5);

        in("globex", () -> {
            // 14 months ago, 12 months ago, and further ahead than any table.
            for (String at : new String[] {"now() - interval '14 months'", "now() - interval '12 months' + interval '1 hour'", "now() + interval '1 year'"}) {
                jdbc.sql("insert into common.activity_log (at, login_id, action) values (" + at + ", 'months', 'SAVE')").update();
                jdbc.sql("insert into common.change_log (at, login_id, module, entity, record_id, action, changes) values (" + at + ", 'months', 'test', 'Month', 1, 'UPDATE', '{}')").update();
            }
            for (int twice = 0; twice < 2; twice++) {
                jdbc.sql("select common.add_history_months(3)").query((row, n) -> 0).list();
                jdbc.sql("select common.drop_old_activities(12)").query((row, n) -> 0).list();
            }
            return null;
        });
        assertThat(count("activity_log", "")).isEqualTo(2);
        assertThat(count("change_log", "")).as("changes are never dropped").isEqualTo(3);
        // Moved to its own month, except the one that is still too far ahead.
        assertThat(count("activity_log_other", "")).isEqualTo(1);
        assertThat(count("change_log_other", "")).isEqualTo(1);
        in("globex", () -> jdbc.sql("delete from common.activity_log where login_id = 'months'").update() + jdbc.sql("delete from common.change_log where login_id = 'months'").update());
    }

    private long count(String table, String condition) {
        return in("globex", () -> jdbc.sql("select count(*) from common." + table + " where login_id = 'months'" + condition).query(Long.class).single());
    }

    /** The catalog has a database and a log of its own: nothing here may write there, or into a company. */
    @Test
    void whatSystemAdministratorsDoToTheCatalogIsNotHere() throws Exception {
        long acme = lastActivity("acme");
        String login = "his-" + UUID.randomUUID().toString().substring(0, 8);
        assertThat(call("POST", "/api/system/administrators", systemToken("root"), "{\"loginId\":\"%s\",\"displayName\":\"x\"}".formatted(login)).status()).isEqualTo(201);
        assertThat(in("acme", () -> jdbc.sql("select count(*) from common.activity_log where id > ? and login_id = 'root'").param(acme).query(Long.class).single())).isZero();
        assertThat(in("acme", () -> jdbc.sql("select count(*) from common.change_log where record_code = ?").param(login).query(Long.class).single())).isZero();
    }
}
