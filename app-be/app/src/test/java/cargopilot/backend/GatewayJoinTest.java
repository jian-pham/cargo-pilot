package cargopilot.backend;

import static org.assertj.core.api.Assertions.assertThat;

import com.nimbusds.jose.JOSEObjectType;
import com.nimbusds.jose.jwk.RSAKey;
import com.nimbusds.jose.jwk.gen.RSAKeyGenerator;
import com.nimbusds.jwt.JWTClaimsSet;
import com.nimbusds.jwt.SignedJWT;
import java.io.IOException;
import java.net.ServerSocket;
import java.net.URI;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.file.Files;
import java.nio.file.Path;
import java.security.interfaces.RSAPublicKey;
import java.sql.DriverManager;
import java.time.Instant;
import java.util.Date;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.TimeUnit;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.TestInstance;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.redis.core.StringRedisTemplate;
import tools.jackson.databind.JsonNode;

/** The packaged gateway in front of the application, with a real Redis between them (ADR 0008). */
@TestInstance(TestInstance.Lifecycle.PER_CLASS)
class GatewayJoinTest extends RunningApplication {
    private static final Path GATEWAY_LOG = Path.of("build/tmp/gateway-under-test.log");

    @Autowired
    StringRedisTemplate redis;

    private Process gateway;
    private int gatewayPort;

    @BeforeAll
    void startTheGateway() throws Exception {
        try (var free = new ServerSocket(0)) {
            gatewayPort = free.getLocalPort();
        }
        var command = new ProcessBuilder(Path.of(System.getProperty("java.home"), "bin", "java").toString(), "-Xmx160m", "-jar", System.getProperty("gateway.jar"))
                .redirectErrorStream(true).redirectOutput(GATEWAY_LOG.toFile());
        command.environment().put("PORT", String.valueOf(gatewayPort));
        command.environment().put("BACKEND_URL", "http://localhost:" + port);
        command.environment().put("REDIS_HOST", REDIS.getHost());
        command.environment().put("REDIS_PORT", String.valueOf(REDIS.getMappedPort(6379)));
        gateway = command.start();
        var deadline = Instant.now().plusSeconds(90);
        while (!isUp()) {
            assertThat(gateway.isAlive() && Instant.now().isBefore(deadline)).as(() -> logOfTheGateway()).isTrue();
            Thread.sleep(200);
        }
    }

    @AfterAll
    void stopTheGateway() throws Exception {
        if (gateway != null && !gateway.destroyForcibly().waitFor(10, TimeUnit.SECONDS)) {
            throw new IllegalStateException("the gateway does not stop");
        }
    }

    private boolean isUp() throws InterruptedException {
        try {
            return through("GET", "/actuator/health", null, null).status() == 200;
        } catch (InterruptedException e) {
            throw e;
        } catch (Exception e) {
            return false;
        }
    }

    private static String logOfTheGateway() {
        try {
            return Files.readString(GATEWAY_LOG);
        } catch (IOException e) {
            return e.toString();
        }
    }

    /** The same call as {@link #call}, by way of the gateway. */
    private Reply through(String method, String path, String token, String body) throws Exception {
        return callAt(gatewayPort, method, path, token, body);
    }

    private Reply refresh(JsonNode session) throws Exception {
        return through("POST", "/api/auth/refresh", null, refreshBody(session));
    }

    private static String refreshBody(JsonNode session) {
        return "{\"tenant\":\"acme\",\"refreshToken\":\"%s\"}".formatted(session.path("refreshToken").asString());
    }

    private static String access(JsonNode session) {
        return session.path("accessToken").asString();
    }

    private void assertServed(JsonNode session) throws Exception {
        assertThat(through("GET", "/api/partners", access(session), null).status()).isEqualTo(200);
    }

    private void assertEnded(JsonNode session) throws Exception {
        var refused = through("GET", "/api/partners", access(session), null);
        assertThat(refused.status()).isEqualTo(401);
        assertThat(refused.body().path("code").asString()).isEqualTo("unauthenticated");
        assertThat(refresh(session).status()).isEqualTo(401);
    }

    @Test
    void signInRenewalAndSignOutWorkThroughTheGateway() throws Exception {
        var answer = through("POST", "/api/auth/login", null, "{\"tenant\":\"acme\",\"loginId\":\"admin\",\"password\":\"cargopilot\"}");
        assertThat(answer.status()).isEqualTo(200);
        var session = answer.body().path("data");
        assertServed(session);
        assertThat(through("GET", "/api/context", access(session), null).body().path("data").path("loginId").asString()).isEqualTo("admin");
        var renewed = refresh(session);
        assertThat(renewed.status()).isEqualTo(200);
        assertServed(renewed.body().path("data"));
        assertThat(through("POST", "/api/auth/logout", null, refreshBody(renewed.body().path("data"))).status()).isEqualTo(204);
        assertEnded(renewed.body().path("data"));
    }

    /** History AC-6, and answer 4: the address comes from the gateway, not from whoever signs in. */
    @Test
    void aSignInIsRecordedWithTheAddressThatTheGatewaySaw() throws Exception {
        var request = HttpRequest.newBuilder(URI.create("http://localhost:" + gatewayPort + "/api/auth/login")).header("Content-Type", "application/json")
                .header("X-Client-Address", "203.0.113.7").header("X-Forwarded-For", "203.0.113.8")
                .POST(HttpRequest.BodyPublishers.ofString("{\"tenant\":\"acme\",\"loginId\":\"acc\",\"password\":\"cargopilot\"}")).build();
        assertThat(http.send(request, HttpResponse.BodyHandlers.ofString()).statusCode()).isEqualTo(200);
        String admin = access(login("acme", "admin"));
        String found = "";
        for (int i = 0; i < 60 && found.isEmpty(); i++) {
            Thread.sleep(50);
            found = through("GET", "/api/activities?action=SIGN_IN&loginId=acc", admin, null).body().path("data").path(0).path("clientIp").asString("");
        }
        assertThat(found).isIn("127.0.0.1", "0:0:0:0:0:0:0:1");
    }

    @Test
    void anAccessTokenHasTheAgreedShapeAndItsKeyIsPublished() throws Exception {
        var token = SignedJWT.parse(token("acme", "ops"));
        assertThat(token.getHeader().getType()).isEqualTo(new JOSEObjectType("at+jwt"));
        var claims = token.getJWTClaimsSet();
        assertThat(claims.getClaims().keySet()).containsExactlyInAnyOrder("iss", "aud", "sub", "client_id", "iat", "exp", "jti", "tenant", "sid", "name",
                "office", "zoneinfo");
        assertThat(claims.getIssuer()).isEqualTo("cargopilot");
        assertThat(claims.getAudience()).containsExactly("cargopilot-api");
        assertThat(claims.getClaim("client_id")).isEqualTo("cargopilot-web");

        var keys = call("GET", "/.well-known/jwks.json", null, null);
        assertThat(keys.status()).isEqualTo(200);
        assertThat(keys.body().path("keys")).hasSize(2).allSatisfy(key ->
                assertThat(key.propertyNames()).containsExactlyInAnyOrder("kty", "use", "alg", "kid", "n", "e"));
        assertThat(keys.body().path("keys").findValuesAsString("kid")).contains(token.getHeader().getKeyID());
        assertThat(through("GET", "/.well-known/jwks.json", null, null).status()).isEqualTo(404);
    }

    @Test
    void signingOutEndsThatSessionAtOnceAndNoOther() throws Exception {
        var left = login("acme", "ops");
        var kept = login("acme", "ops");
        assertServed(left);
        // Straight to the application: the gateway still learns of it.
        assertThat(call("POST", "/api/auth/logout", null, refreshBody(left)).status()).isEqualTo(204);
        assertEnded(left);
        assertServed(kept);
        assertThat(refresh(kept).status()).isEqualTo(200);
        String sid = SignedJWT.parse(access(left)).getJWTClaimsSet().getStringClaim("sid");
        assertThat(redis.getExpire("revoked:" + sid)).isBetween(840L, 900L);
    }

    @Test
    void aSpentRefreshTokenEndsTheSessionOfBothHolders() throws Exception {
        var first = login("acme", "ops");
        var other = login("acme", "ops");
        var second = refresh(first).body().path("data");
        assertServed(first);
        assertServed(second);
        assertThat(refresh(first).status()).isEqualTo(401);
        assertEnded(second);
        assertEnded(first);
        assertServed(other);
    }

    @Test
    void signingOutEverywhereEndsEverySessionOfThatUserOnly() throws Exception {
        var here = login("acme", "acc");
        var there = login("acme", "acc");
        var colleague = login("acme", "viewer");
        assertThat(through("POST", "/api/auth/logout-everywhere", null, null).status()).isEqualTo(401);
        assertThat(through("POST", "/api/auth/logout-everywhere", access(here), null).status()).isEqualTo(204);
        assertEnded(here);
        assertEnded(there);
        assertServed(colleague);
        assertServed(login("acme", "acc"));
    }

    @Test
    void anAdministratorEndsTheSessionsOfAUserOfTheirCompany() throws Exception {
        var user = login("acme", "admin");
        var viewer = login("acme", "viewer");
        var namesake = login("globex", "admin");
        String path = "/api/users/viewer/sessions";
        assertThat(through("DELETE", path, access(viewer), null).status()).isEqualTo(403);
        assertThat(through("DELETE", "/api/users/nobody/sessions", access(user), null).status()).isEqualTo(404);
        assertThat(through("DELETE", path, access(user), null).status()).isEqualTo(204);
        assertEnded(viewer);
        assertServed(user);
        // Both companies have an admin. Only the one of the caller's company is meant.
        assertThat(through("DELETE", "/api/users/admin/sessions", access(user), null).status()).isEqualTo(204);
        assertEnded(user);
        assertServed(namesake);
    }

    @Test
    void aNewLinkOrMakingInactiveEndsTheSessionOfASystemAdministratorAtTheGateway() throws Exception {
        String root = systemToken("sysadmin");
        var made = through("POST", "/api/system/administrators", root, "{\"loginId\":\"gate\",\"displayName\":\"Gate\"}").body().path("data");
        String path = "/api/system/administrators/" + made.path("administrator").path("id").asLong();
        String link = made.path("link").asString();
        String password = "{\"token\":\"%s\",\"password\":\"a good password\"}".formatted(link.substring(link.indexOf('#') + 1));
        assertThat(through("POST", "/api/system/auth/password", null, password).status()).isEqualTo(204);

        String first = systemSession();
        assertThat(through("GET", "/api/system/context", first, null).status()).isEqualTo(200);
        assertThat(through("POST", path + "/password-link", root, null).status()).isEqualTo(201);
        assertThat(through("GET", "/api/system/context", first, null).status()).isEqualTo(401);

        String second = systemSession();
        int version = through("GET", "/api/system/administrators?q=gate", second, null).body().path("data").get(0).path("version").asInt();
        assertThat(through("PUT", path, root, "{\"displayName\":\"Gate\",\"active\":false,\"version\":" + version + "}").status()).isEqualTo(200);
        assertThat(through("GET", "/api/system/context", second, null).status()).isEqualTo(401);
    }

    private String systemSession() throws Exception {
        var answer = through("POST", "/api/system/auth/login", null, "{\"loginId\":\"gate\",\"password\":\"a good password\"}");
        assertThat(answer.status()).isEqualTo(200);
        return access(answer.body().path("data"));
    }

    @Test
    void tokensOfAReplacedKeyWorkUntilTheyExpireAndForeignOnesNever() throws Exception {
        var retired = new RSAKey.Builder((RSAPublicKey) RETIRED_KEY.getPublic()).privateKey(RETIRED_KEY.getPrivate()).keyIDFromThumbprint().build();
        var good = SignedJWT.parse(token("acme", "admin"));
        assertThat(good.getHeader().getKeyID()).isNotEqualTo(retired.getKeyID());
        var claims = good.getJWTClaimsSet();
        String old = sign(retired, claims);
        for (int at : new int[] {port, gatewayPort}) {
            assertThat(callAt(at, "GET", "/api/partners", old, null).status()).as("replaced key").isEqualTo(200);
        }

        String[] parts = good.serialize().split("\\.");
        String[] others = token("globex", "admin").split("\\.");
        var bad = new LinkedHashMap<String, String>();
        bad.put("expired", sign(retired, new JWTClaimsSet.Builder(claims).expirationTime(Date.from(Instant.now().minusSeconds(2))).build()));
        bad.put("unknown key", sign(new RSAKeyGenerator(2048).keyID("x").generate(), claims));
        bad.put("foreign key under a known id", sign(new RSAKeyGenerator(2048).keyID(good.getHeader().getKeyID()).generate(), claims));
        bad.put("tampered", parts[0] + "." + others[1] + "." + parts[2]);
        bad.put("wrong audience", sign(retired, new JWTClaimsSet.Builder(claims).audience("cargopilot-system").build()));
        bad.put("no session", sign(retired, new JWTClaimsSet.Builder(claims).claim("sid", null).build()));
        for (var token : bad.entrySet()) {
            for (int at : new int[] {port, gatewayPort}) {
                assertThat(callAt(at, "GET", "/api/partners", token.getValue(), null).status()).as(token.getKey()).isEqualTo(401);
            }
        }
    }

    /** AC-6: by way of the gateway, and straight to the application as well. */
    @Test
    void eachKindOfTokenIsRefusedOnTheCallsOfTheOther() throws Exception {
        String system = systemToken("root");
        String user = token("acme", "admin");
        var retired = new RSAKey.Builder((RSAPublicKey) RETIRED_KEY.getPublic()).privateKey(RETIRED_KEY.getPrivate()).keyIDFromThumbprint().build();
        String withCompany = sign(retired, new JWTClaimsSet.Builder(SignedJWT.parse(system).getJWTClaimsSet()).claim("tenant", "acme").build());
        String forBoth = sign(retired, new JWTClaimsSet.Builder(SignedJWT.parse(user).getJWTClaimsSet()).audience(List.of("cargopilot-api", "cargopilot-system")).build());
        for (int at : new int[] {port, gatewayPort}) {
            var served = callAt(at, "GET", "/api/system/context", system, null);
            assertThat(served.status()).isEqualTo(200);
            assertThat(served.body().path("data").toString()).isEqualTo("{\"loginId\":\"root\",\"displayName\":\"root name\",\"shortcuts\":{},\"animations\":true}");
            assertThat(callAt(at, "GET", "/api/context", user, null).status()).isEqualTo(200);
            for (String path : new String[] {"/api/context", "/api/partners"}) {
                assertThat(callAt(at, "GET", path, system, null).status()).as(path).isEqualTo(401);
            }
            assertThat(callAt(at, "DELETE", "/api/users/viewer/sessions", system, null).status()).isEqualTo(401);
            var refused = callAt(at, "GET", "/api/system/context", user, null);
            assertThat(refused.status()).isEqualTo(401);
            assertThat(refused.body().path("code").asString()).isEqualTo("unauthenticated");
            assertThat(callAt(at, "GET", "/api/system/context", null, null).status()).isEqualTo(401);
            for (String mixed : new String[] {withCompany, forBoth}) {
                assertThat(callAt(at, "GET", "/api/system/context", mixed, null).status()).isEqualTo(401);
                assertThat(callAt(at, "GET", "/api/context", mixed, null).status()).isEqualTo(401);
            }
        }
    }

    /** Never a success while the access token still works; but the renewal is stopped, and signing out again completes it. */
    @Test
    void signingOutWithoutRedisSaysThatItIsNotComplete() throws Exception {
        var session = login("acme", "ops");
        REDIS.getDockerClient().pauseContainerCmd(REDIS.getContainerId()).exec();
        try {
            var answer = call("POST", "/api/auth/logout", null, refreshBody(session));
            assertThat(answer.status()).isEqualTo(503);
            assertThat(answer.body().path("code").asString()).isEqualTo("unavailable");
            assertThat(call("POST", "/api/auth/logout-everywhere", access(session), null).status()).isEqualTo(503);
            assertThat(tryLogin("acme", "ops", "cargopilot").status()).isEqualTo(200);
            assertThat(call("POST", "/api/auth/refresh", null, refreshBody(session)).status()).isEqualTo(401);
        } finally {
            REDIS.getDockerClient().unpauseContainerCmd(REDIS.getContainerId()).exec();
        }
        redis.delete("revoked:" + SignedJWT.parse(access(session)).getJWTClaimsSet().getStringClaim("sid"));
        assertServed(session);
        // Already revoked in the database, and still told to the gateway.
        assertThat(call("POST", "/api/auth/logout-everywhere", access(session), null).status()).isEqualTo(204);
        assertEnded(session);
    }

    /** The renewal has begun when the user signs out everywhere. Its new token must not outlive the session. */
    @Test
    void aRenewalUnderWayDoesNotSurviveSigningOutEverywhere() throws Exception {
        var session = login("acme", "acc");
        try (var db = DriverManager.getConnection("jdbc:postgresql://" + DB.getHost() + ":" + DB.getMappedPort(5432) + "/cargopilot_acme", "cargopilot", "cargopilot");
                var statement = db.createStatement()) {
            db.setAutoCommit(false);
            statement.executeQuery("select 1 from platform.app_user where login_id = 'acc' for update").close();
            var renewal = later("/api/auth/refresh", null, refreshBody(session));
            waitForLocks(1);
            var signOut = later("/api/auth/logout-everywhere", access(session), null);
            waitForLocks(2);
            db.commit();
            assertThat(List.of(renewal.join().status(), signOut.join().status())).containsExactly(200, 204);
            assertEnded(renewal.join().body().path("data"));
        }
    }

    private CompletableFuture<Reply> later(String path, String token, String body) {
        return CompletableFuture.supplyAsync(() -> {
            try {
                return call("POST", path, token, body);
            } catch (Exception e) {
                throw new IllegalStateException(e);
            }
        }, task -> Thread.ofVirtual().start(task));
    }

    private static void waitForLocks(int expected) throws Exception {
        var deadline = Instant.now().plusSeconds(20);
        try (var db = DriverManager.getConnection("jdbc:postgresql://" + DB.getHost() + ":" + DB.getMappedPort(5432) + "/cargopilot_acme", "cargopilot", "cargopilot");
                var statement = db.createStatement()) {
            for (int waiting = 0; waiting < expected; Thread.sleep(50)) {
                assertThat(Instant.now()).isBefore(deadline);
                try (var row = statement.executeQuery("select count(*) from pg_stat_activity where datname = current_database() and wait_event_type = 'Lock'")) {
                    row.next();
                    waiting = row.getInt(1);
                }
            }
        }
    }
}
