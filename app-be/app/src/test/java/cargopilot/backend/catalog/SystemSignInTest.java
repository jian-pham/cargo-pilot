package cargopilot.backend.catalog;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import cargopilot.backend.RunningApplication;
import cargopilot.backend.catalog.application.port.in.AdministratorService;
import com.nimbusds.jwt.SignedJWT;
import java.nio.file.Files;
import java.time.Duration;
import java.util.List;
import java.util.Map;
import java.util.concurrent.CompletableFuture;
import java.util.stream.Stream;
import javax.sql.DataSource;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;
import tools.jackson.databind.JsonNode;

/** Who the system administrators are. AC numbers: tenants-and-subscriptions.md. */
class SystemSignInTest extends RunningApplication {
    private static final String LINK = "http://localhost:3000/system/password#";

    @Autowired
    @Qualifier("catalog")
    DataSource catalog;

    @Autowired
    StringRedisTemplate redis;

    @Autowired
    @Qualifier("catalog")
    PlatformTransactionManager transactions;

    @Autowired
    AdministratorService administrators;

    private JdbcClient jdbc;

    @BeforeEach
    void open() {
        jdbc = JdbcClient.create(catalog);
    }

    private Reply tryLogin(String login, String password) throws Exception {
        return call("POST", "/api/system/auth/login", null, "{\"loginId\":\"%s\",\"password\":\"%s\"}".formatted(login, password));
    }

    private JsonNode session(String login, String password) throws Exception {
        var reply = tryLogin(login, password);
        assertThat(reply.status()).isEqualTo(200);
        return reply.body().path("data");
    }

    private Reply refresh(JsonNode session) throws Exception {
        return call("POST", "/api/system/auth/refresh", null, "{\"refreshToken\":\"%s\"}".formatted(session.path("refreshToken").asString()));
    }

    private Reply choose(String token, String password) throws Exception {
        return call("POST", "/api/system/auth/password", null, "{\"token\":\"%s\",\"password\":\"%s\"}".formatted(token, password));
    }

    private JsonNode create(String login) throws Exception {
        var made = call("POST", "/api/system/administrators", systemToken("sysadmin"), "{\"loginId\":\"%s\",\"displayName\":\" %s name \"}".formatted(login, login));
        assertThat(made.status()).isEqualTo(201);
        return made.body().path("data");
    }

    private static String tokenOf(JsonNode answer) {
        assertThat(answer.path("link").asString()).startsWith(LINK);
        return answer.path("link").asString().substring(LINK.length());
    }

    /** A new administrator who has chosen the password. */
    private long administrator(String login) throws Exception {
        var made = create(login);
        assertThat(choose(tokenOf(made), "a good password").status()).isEqualTo(204);
        return made.path("administrator").path("id").asLong();
    }

    private Reply change(String caller, long id, boolean active) throws Exception {
        int version = jdbc.sql("select version from catalog.system_account where id = ?").param(id).query(Integer.class).single();
        String name = jdbc.sql("select display_name from catalog.system_account where id = ?").param(id).query(String.class).single();
        return call("PUT", "/api/system/administrators/" + id, systemToken(caller), "{\"displayName\":\"%s\",\"active\":%s,\"version\":%d}".formatted(name, active, version));
    }

    private void assertEnded(JsonNode session) throws Exception {
        assertThat(refresh(session).body().path("code").asString()).isEqualTo("badRefreshToken");
        // What the gateway looks for. That it then refuses the access token: GatewayJoinTest.
        String sid = SignedJWT.parse(session.path("accessToken").asString()).getJWTClaimsSet().getStringClaim("sid");
        assertThat(redis.hasKey("revoked:" + sid)).isTrue();
    }

    @Test
    void anAdministratorSignsInRenewsAndSignsOut() throws Exception {
        var session = session("sysadmin", "cargopilot");
        assertThat(session.path("displayName").asString()).isEqualTo("System Administrator");
        assertThat(session.path("expiresIn").asInt()).isEqualTo(900);
        var claims = SignedJWT.parse(session.path("accessToken").asString()).getJWTClaimsSet();
        assertThat(claims.getAudience()).containsExactly("cargopilot-system");
        assertThat(claims.getClaims().keySet()).containsExactlyInAnyOrder("iss", "aud", "sub", "client_id", "iat", "exp", "jti", "sid", "name");
        assertThat(call("GET", "/api/system/context", session.path("accessToken").asString(), null).body().path("data").path("loginId").asString())
                .isEqualTo("sysadmin");

        var renewed = refresh(session);
        assertThat(renewed.status()).isEqualTo(200);
        String body = "{\"refreshToken\":\"%s\"}".formatted(renewed.body().path("data").path("refreshToken").asString());
        assertThat(call("POST", "/api/system/auth/logout", null, body).status()).isEqualTo(204);
        assertEnded(renewed.body().path("data"));
    }

    @Test
    void aRefreshTokenUsedTwiceEndsTheSession() throws Exception {
        var first = session("sysadmin", "cargopilot");
        var second = refresh(first).body().path("data");
        assertThat(refresh(first).status()).isEqualTo(401);
        assertEnded(second);
        assertThat(jdbc.sql("select count(*) from catalog.system_refresh_token where token_hash = ?").param(second.path("refreshToken").asString())
                .query(Long.class).single()).as("stored as it is").isZero();
    }

    @Test
    void fiveWrongPasswordsLockTheLoginAndEveryRefusalLooksTheSame() throws Exception {
        administrator("locked");
        var unknown = tryLogin("nobody", "a good password");
        assertThat(unknown.status()).isEqualTo(401);
        assertThat(unknown.body().path("code").asString()).isEqualTo("badCredentials");
        for (int i = 0; i < 5; i++) {
            assertThat(tryLogin("locked", "wrong")).isEqualTo(unknown);
        }
        assertThat(tryLogin("locked", "a good password")).isEqualTo(unknown);
        assertThat(jdbc.sql("select locked_until between now() + interval '14 minutes' and now() + interval '15 minutes' from catalog.system_account where login_id = 'locked'")
                .query(Boolean.class).single()).isTrue();
        jdbc.sql("update catalog.system_account set locked_until = now() - interval '1 second' where login_id = 'locked'").update();
        assertThat(tryLogin("locked", "a good password").status()).isEqualTo(200);
        // The accounts of a company are others, whatever the login.
        assertThat(tryLogin("admin", "cargopilot")).isEqualTo(unknown);
        assertThat(tryLogin("acme", "sysadmin", "cargopilot").status()).isEqualTo(401);
    }

    @Test
    void aLinkChoosesAPasswordOnceAndOnlyForADay() throws Exception {
        var made = create("linked");
        assertThat(made.path("administrator").path("displayName").asString()).isEqualTo("linked name");
        assertThat(Duration.ofMillis(made.path("expiresAt").path("epoch").asLong() - System.currentTimeMillis())).isBetween(Duration.ofHours(23), Duration.ofHours(24));
        String token = tokenOf(made);
        assertThat(tryLogin("linked", "").status()).isEqualTo(400);
        assertThat(tryLogin("linked", "a good password").status()).as("no password yet").isEqualTo(401);

        // Too short by one, and 30 characters that are 90 bytes. Neither spends the link.
        for (var bad : Map.of("elevenchars", "tooShort", "ế".repeat(30), "tooManyBytes", "a".repeat(73), "tooManyBytes").entrySet()) {
            var refused = choose(token, bad.getKey());
            assertThat(refused.status()).isEqualTo(400);
            assertThat(refused.body().path("code").asString()).isEqualTo("validation");
            assertThat(refused.body().path("fields").get(0).path("name").asString()).isEqualTo("password");
            assertThat(refused.body().path("fields").get(0).path("code").asString()).isEqualTo(bad.getValue());
        }
        assertThat(choose(token, "elevenchars").body().path("fields").get(0).path("message").asString()).isEqualTo("At least 12 characters.");
        assertThat(choose(token, "a good password").status()).isEqualTo(204);
        session("linked", "a good password");
        assertThat(choose(token, "another password").body().path("code").asString()).isEqualTo("badLink");

        long id = made.path("administrator").path("id").asLong();
        String path = "/api/system/administrators/" + id + "/password-link";
        var before = session("linked", "a good password");
        String replaced = tokenOf(call("POST", path, systemToken("sysadmin"), null).body().path("data"));
        assertEnded(before);
        String current = tokenOf(call("POST", path, systemToken("sysadmin"), null).body().path("data"));
        assertThat(choose(replaced, "another password").status()).isEqualTo(401);
        jdbc.sql("update catalog.system_account set link_expires_at = now() where id = ?").param(id).update();
        assertThat(choose(current, "another password").status()).isEqualTo(401);
        session("linked", "a good password");
        assertThat(call("POST", "/api/system/administrators/999999/password-link", systemToken("sysadmin"), null).status()).isEqualTo(404);

        assertThat(jdbc.sql("select created_by || ' ' || action || ' ' || coalesce(tenant_code, '-') from catalog.audit_log where after_value like '%\"linked\"%' order by id")
                .query(String.class).list()).containsExactly("sysadmin CREATE_ADMINISTRATOR -", "sysadmin ADMINISTRATOR_PASSWORD_LINK -", "sysadmin ADMINISTRATOR_PASSWORD_LINK -");
        String log = Files.readString(LOG);
        var stored = jdbc.sql("select a::text from catalog.audit_log a union all select s::text from catalog.system_account s").query(String.class).list();
        for (String secret : List.of(token, replaced, current, "a good password")) {
            assertThat(log.contains(secret)).isFalse();
            assertThat(stored).noneMatch(row -> row.contains(secret));
        }
    }

    @Test
    void makingSomebodyInactiveEndsTheirSessionsButNobodyStopsThemselves() throws Exception {
        long id = administrator("leaver");
        var session = session("leaver", "a good password");
        var own = change("leaver", id, false);
        assertThat(own.status()).isEqualTo(409);
        assertThat(own.body().path("code").asString()).isEqualTo("ownAccount");
        assertThat(refresh(session).status()).isEqualTo(200);

        session = session("leaver", "a good password");
        var stopped = change("sysadmin", id, false);
        assertThat(stopped.status()).isEqualTo(200);
        assertThat(stopped.body().path("data").path("active").asBoolean()).isFalse();
        assertEnded(session);
        assertThat(tryLogin("leaver", "a good password").status()).isEqualTo(401);
        assertThat(change("sysadmin", id, true).status()).isEqualTo(200);
        session("leaver", "a good password");

        String stale = "{\"displayName\":\"x\",\"active\":true,\"version\":0}";
        assertThat(call("PUT", "/api/system/administrators/" + id, systemToken("sysadmin"), stale).body().path("code").asString()).isEqualTo("staleVersion");
        var taken = call("POST", "/api/system/administrators", systemToken("sysadmin"), "{\"loginId\":\"leaver\",\"displayName\":\"x\"}");
        assertThat(taken.body().path("code").asString()).isEqualTo("conflict");
        var found = call("GET", "/api/system/administrators?q=LEAV", systemToken("sysadmin"), null).body();
        assertThat(found.path("meta").path("total").asInt()).isEqualTo(1);
        assertThat(found.path("data").get(0).propertyNames()).containsExactlyInAnyOrder("id", "loginId", "displayName", "active", "version");
        var one = call("GET", "/api/system/administrators/" + id, systemToken("sysadmin"), null);
        assertThat(one.status()).isEqualTo(200);
        assertThat(one.body().path("data")).isEqualTo(found.path("data").get(0));
        assertThat(call("GET", "/api/system/administrators/999999", systemToken("sysadmin"), null).status()).isEqualTo(404);
    }

    @Test
    void aTableOfAdministratorsIsSavedAsAWhole() throws Exception {
        long one = administrator("table-one");
        long two = administrator("table-two");
        var session = session("table-one", "a good password");
        String added = "{\"loginId\":\"%s\",\"displayName\":\" New \"}";
        String row = "{\"id\":%d,\"displayName\":\"%s\",\"active\":%s,\"version\":%d}";
        int first = version(one);
        int second = version(two);

        // Nothing of a refused table is kept, and nobody is signed out by it.
        rowsRefused("sysadmin", 400, added.formatted("table-new") + "," + added.formatted("table-two") + "," + added.formatted("table-new"), row.formatted(one, "Lost", false, first),
                "added[1].loginId inUse", "added[2].loginId inUse");
        rowsRefused("table-two", 400, "", row.formatted(one, "Lost", false, first) + "," + row.formatted(two, "Lost", false, second), "changed[1].active ownAccount");
        rowsRefused("sysadmin", 409, "", row.formatted(one, "Lost", false, first) + "," + row.formatted(two, "Lost", true, second + 5), "changed[1].version staleVersion");
        rowsRefused("sysadmin", 400, "", row.formatted(one, "a", true, first) + "," + row.formatted(one, "b", true, first) + "," + row.formatted(999999, "c", true, 0),
                "changed[1].id invalid", "changed[2].id invalid");
        assertThat(version(one)).isEqualTo(first);
        session = refresh(session).body().path("data");

        var saved = table("sysadmin", added.formatted("table-new") + "," + added.formatted("table-other"), row.formatted(two, " Two ", true, second) + "," + row.formatted(one, "One", false, first));
        assertThat(saved.status()).as(saved.body().toString()).isEqualTo(200);
        var data = saved.body().path("data");
        assertThat(data.path("added")).extracting(made -> made.path("administrator").path("loginId").asString()).containsExactly("table-new", "table-other");
        assertThat(data.path("changed")).extracting(changed -> changed.path("displayName").asString()).containsExactly("Two", "One");
        assertThat(data.path("changed").get(1).path("active").asBoolean()).isFalse();
        assertEnded(session);
        // Each new one has a link of their own.
        for (var made : data.path("added")) {
            assertThat(choose(tokenOf(made), "a good password").status()).isEqualTo(204);
            session(made.path("administrator").path("loginId").asString(), "a good password");
        }
        // The version in the answer is good for the next change.
        var again = data.path("changed").get(0);
        assertThat(table("sysadmin", "", row.formatted(two, "Again", true, again.path("version").asInt())).status()).isEqualTo(200);
    }

    @Test
    void aTableLeavesOneAdministratorActive() throws Exception {
        long gone = administrator("table-gone");
        long last = administrator("table-last");
        String row = "{\"id\":%d,\"displayName\":\"x\",\"active\":false,\"version\":%d}";
        try {
            // The token of somebody who is not active any more still counts for a moment.
            jdbc.sql("update catalog.system_account set active = (login_id = 'table-last')").update();
            rowsRefused("table-gone", 400, "", row.formatted(last, version(last)), "changed[0].active lastAdministrator");
            assertThat(gone).isNotEqualTo(last);
        } finally {
            jdbc.sql("update catalog.system_account set active = true").update();
        }
    }

    private int version(long id) {
        return jdbc.sql("select version from catalog.system_account where id = ?").param(id).query(Integer.class).single();
    }

    private Reply table(String caller, String added, String changed) throws Exception {
        return call("POST", "/api/system/administrators/changes", systemToken(caller), "{\"added\":[%s],\"changed\":[%s]}".formatted(added, changed));
    }

    private void rowsRefused(String caller, int status, String added, String changed, String... fields) throws Exception {
        var reply = table(caller, added, changed);
        assertThat(reply.status()).as(reply.body().toString()).isEqualTo(status);
        assertThat(reply.body().path("fields")).extracting(field -> field.path("name").asString() + " " + field.path("code").asString()).containsExactlyInAnyOrder(fields);
        assertThat(reply.body().path("fields")).allSatisfy(field -> assertThat(field.path("message").asString()).isNotBlank());
    }

    /** Also when two of them do it to each other at the same moment. */
    @Test
    void oneAdministratorAlwaysStaysActive() throws Exception {
        long one = administrator("one");
        long two = administrator("two");
        var others = jdbc.sql("select id from catalog.system_account where active and login_id not in ('one', 'two')").query(Long.class).list();
        try {
            for (long other : others) {
                assertThat(change("one", other, false).status()).isEqualTo(200);
            }
            var answers = Stream.of(new Object[] {"one", two}, new Object[] {"two", one}).map(who -> CompletableFuture.supplyAsync(() -> {
                try {
                    return change((String) who[0], (long) who[1], false);
                } catch (Exception e) {
                    throw new IllegalStateException(e);
                }
            }, task -> Thread.ofVirtual().start(task))).toList().stream().map(CompletableFuture::join).toList();
            assertThat(answers).extracting(Reply::status).containsExactlyInAnyOrder(200, 409);
            assertThat(answers).extracting(answer -> answer.body().path("code").asString("")).contains("lastAdministrator");
            assertThat(jdbc.sql("select count(*) from catalog.system_account where active").query(Long.class).single()).isEqualTo(1);
        } finally {
            jdbc.sql("update catalog.system_account set active = true").update();
        }
    }

    /** --create-administrator, when nobody can sign in (three-levels.md). Undone at the end, because the other tests need their administrators. */
    @Test
    void theOperatorLetsInTheFirstAdministrator() {
        new TransactionTemplate(transactions).executeWithoutResult(status -> {
            var ours = JdbcClient.create(catalog);
            ours.sql("update catalog.system_account set active = false").update();
            assertThat(administrators.letIn("very-first").link()).startsWith(LINK);
            assertThat(ours.sql("select active from catalog.system_account where login_id = 'very-first'").query(Boolean.class).single()).isTrue();
            assertThat(ours.sql("select created_by from catalog.audit_log where action = 'CREATE_ADMINISTRATOR' and after_value like '%very-first%'").query(String.class).single()).isEqualTo("system");
            assertThatThrownBy(() -> administrators.letIn("a-second")).isInstanceOf(IllegalStateException.class).hasMessageContaining("active administrator exists");
            assertThatThrownBy(() -> administrators.letIn("sysadmin")).isInstanceOf(IllegalStateException.class).hasMessageContaining("inactive");
            status.setRollbackOnly();
        });
    }

    @Test
    void theOperatorGivesAnAdministratorWhoLostThePasswordANewLink() throws Exception {
        administrator("forgetful");
        String link = administrators.letIn("forgetful").link();
        assertThat(choose(link.substring(LINK.length()), "another long password").status()).isEqualTo(204);
        assertThat(tryLogin("forgetful", "another long password").status()).isEqualTo(200);
    }
}
