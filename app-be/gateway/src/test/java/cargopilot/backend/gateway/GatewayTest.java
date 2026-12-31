package cargopilot.backend.gateway;

import static org.assertj.core.api.Assertions.assertThat;

import com.nimbusds.jose.JWSAlgorithm;
import com.nimbusds.jose.crypto.MACSigner;
import com.nimbusds.jose.crypto.RSASSASigner;
import com.nimbusds.jwt.PlainJWT;
import java.io.IOException;
import java.net.Socket;
import java.net.http.HttpRequest.BodyPublishers;
import java.net.http.HttpResponse;
import java.time.Instant;
import java.util.Date;
import java.util.LinkedHashMap;
import java.util.zip.GZIPInputStream;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.testcontainers.containers.GenericContainer;

/** Who gets in, and what passes through, over real HTTP and a real Redis. */
@ExtendWith(OutputCaptureExtension.class)
class GatewayTest extends GatewayTestBase {
    static final GenericContainer<?> REDIS = new GenericContainer<>("redis:7-alpine").withExposedPorts(6379);
    static final StubApplication APPLICATION = new StubApplication();

    @Autowired
    StringRedisTemplate redis;

    @DynamicPropertySource
    static void properties(DynamicPropertyRegistry registry) {
        REDIS.start();
        APPLICATION.start();
        registry.add("REDIS_HOST", REDIS::getHost);
        registry.add("REDIS_PORT", () -> REDIS.getMappedPort(6379));
        registry.add("BACKEND_URL", () -> "http://localhost:" + APPLICATION.port);
        registry.add("BACKEND_READ_TIMEOUT", () -> "2s");
    }

    @AfterAll
    static void stop() {
        APPLICATION.stop();
        REDIS.stop();
    }

    @Test
    void passesAValidRequestAndItsAnswerUnchanged() throws Exception {
        String token = APPLICATION.token("s1");
        var response = send(request("/api/partners/a%20b?q=%C4%90%E1%BB%91i+t%C3%A1c&page=2", token)
                .header("Content-Type", "application/json").header("Accept-Language", "vi")
                .POST(BodyPublishers.ofString("{\"name\":\"Đối tác\"}")));
        assertThat(response.statusCode()).isEqualTo(200);
        assertThat(response.headers().allValues("X-Own")).containsExactly("kept");
        assertThat(response.headers().allValues("Content-Type")).containsExactly("application/json");
        var seen = json(response);
        assertThat(seen.path("method").asString()).isEqualTo("POST");
        assertThat(java.net.URLDecoder.decode(seen.path("uri").asString(), "UTF-8")).isEqualTo("/api/partners/a b?q=Đối tác&page=2");
        assertThat(seen.path("body").asString()).isEqualTo("{\"name\":\"Đối tác\"}");
        assertThat(seen.path("headers").path("authorization").toString()).isEqualTo("[\"Bearer " + token + "\"]");
        assertThat(seen.path("headers").path("accept-language").toString()).isEqualTo("[\"vi\"]");
        assertThat(get("/api/refused", token).statusCode()).isEqualTo(409);
    }

    @Test
    void passesCompressedAnswersAsTheyAre() throws Exception {
        var response = http.send(request("/api/zipped", APPLICATION.token("s1")).header("Accept-Encoding", "gzip").build(),
                HttpResponse.BodyHandlers.ofInputStream());
        assertThat(response.headers().firstValue("Content-Encoding")).contains("gzip");
        assertThat(new String(new GZIPInputStream(response.body()).readAllBytes())).contains("/api/zipped");
    }

    @Test
    void refusesEveryTokenThatIsNotOurs() throws Exception {
        var key = APPLICATION.keys.getFirst();
        String good = APPLICATION.token("s1");
        String[] parts = good.split("\\.");
        String otherPayload = APPLICATION.token("s2").split("\\.")[1];
        var claims = StubApplication.claims("s1").build();
        var bad = new LinkedHashMap<String, String>();
        bad.put("missing", null);
        bad.put("not a token", "abc");
        bad.put("expired", APPLICATION.token("s1", c -> c.expirationTime(Date.from(Instant.now().minusSeconds(2)))));
        bad.put("no expiry", APPLICATION.token("s1", c -> c.expirationTime(null)));
        bad.put("wrong issuer", APPLICATION.token("s1", c -> c.issuer("other")));
        bad.put("wrong audience", APPLICATION.token("s1", c -> c.audience("cargopilot-system")));
        bad.put("no audience", APPLICATION.token("s1", c -> c.audience((String) null)));
        bad.put("no session", APPLICATION.token("s1", c -> c.claim("sid", null)));
        bad.put("no company", APPLICATION.token("s1", c -> c.claim("tenant", null)));
        bad.put("tampered", parts[0] + "." + otherPayload + "." + parts[2]);
        bad.put("alg none", new PlainJWT(claims).serialize());
        bad.put("public key used as an HMAC secret", StubApplication.sign(
                JWSAlgorithm.HS256, "at+jwt", key.getKeyID(), new MACSigner(key.toRSAPublicKey().getEncoded()), claims));
        bad.put("wrong type", StubApplication.sign(JWSAlgorithm.RS256, "JWT", key.getKeyID(), new RSASSASigner(key), claims));
        bad.put("other algorithm", StubApplication.sign(JWSAlgorithm.RS512, "at+jwt", key.getKeyID(), new RSASSASigner(key), claims));
        bad.put("foreign key under a known id", StubApplication.sign(
                JWSAlgorithm.RS256, "at+jwt", key.getKeyID(), new RSASSASigner(StubApplication.newKey("x")), claims));
        bad.put("unknown key", StubApplication.sign(
                JWSAlgorithm.RS256, "at+jwt", "x", new RSASSASigner(StubApplication.newKey("x")), claims));
        for (var entry : bad.entrySet()) {
            var response = get("/api/partners", entry.getValue());
            assertThat(response.statusCode()).as(entry.getKey()).isEqualTo(401);
            assertRefused(response, 401, "unauthenticated");
        }
        assertThat(get("/api/partners", good).statusCode()).isEqualTo(200);
    }

    /** AC-6 */
    @Test
    void letsEachKindOfTokenReachItsOwnCallsOnly() throws Exception {
        String user = APPLICATION.token("s1");
        String system = APPLICATION.token("s2", c -> c.audience("cargopilot-system").claim("tenant", null));
        assertThat(get("/api/system/tenants", system).statusCode()).isEqualTo(200);
        assertRefused(get("/api/system/tenants", user), 401, "unauthenticated");
        assertRefused(get("/api/partners", system), 401, "unauthenticated");
        // Another spelling of the same path does not change which kind is needed.
        for (String path : new String[] {"/api/%73ystem/tenants", "/api/x/../system/tenants", "/api/system;a=b/tenants"}) {
            assertThat(rawStatus(path, user)).as(path).isEqualTo(401);
        }
        assertThat(rawStatus("/api/system/../partners", system)).isEqualTo(401);
        redis.opsForValue().set("revoked:s2", "1");
        assertRefused(get("/api/system/tenants", system), 401, "unauthenticated");
        redis.delete("revoked:s2");
    }

    @Test
    void refusesARevokedSessionAtOnceAndNoOther() throws Exception {
        String revoked = APPLICATION.token("gone");
        assertThat(get("/api/partners", revoked).statusCode()).isEqualTo(200);
        redis.opsForValue().set("revoked:gone", "1");
        assertRefused(get("/api/partners", revoked), 401, "unauthenticated");
        assertThat(get("/api/partners", APPLICATION.token("other")).statusCode()).isEqualTo(200);
    }

    @Test
    void picksUpANewKeyWithoutARestart() throws Exception {
        String old = APPLICATION.token("s1");
        assertThat(get("/api/partners", old).statusCode()).isEqualTo(200);
        APPLICATION.keys.addFirst(StubApplication.newKey("second"));
        assertThat(get("/api/partners", APPLICATION.token("s1")).statusCode()).isEqualTo(200);
        assertThat(get("/api/partners", old).statusCode()).isEqualTo(200);
    }

    @Test
    void opensOnlyTheListedPaths() throws Exception {
        for (String path : new String[] {"/api/languages", "/api/auth/login", "/api/auth/refresh", "/api/auth/logout", "/api/auth/password-link",
            "/api/system/auth/login", "/api/system/auth/refresh", "/api/system/auth/logout", "/api/system/auth/password"}) {
            assertThat(send(request(path, null).POST(BodyPublishers.ofString("{}"))).statusCode()).isEqualTo(200);
        }
        // A caller whose token has just expired must still be able to renew it.
        assertThat(send(request("/api/auth/refresh", "expired").POST(BodyPublishers.ofString("{}"))).statusCode()).isEqualTo(200);
        assertRefused(get("/api/auth/login/x", null), 401, "unauthenticated");
        assertThat(json(get("/actuator/health", null)).path("status").asString()).isEqualTo("UP");
        String token = APPLICATION.token("s1");
        for (String path : new String[] {"/", "/partners", "/error", "/actuator", "/actuator/env", "/.well-known/jwks.json",
                "/api/../actuator/health", "/api/%2e%2e/.well-known/jwks.json", "/api/..;/partners"}) {
            assertThat(rawStatus(path, token)).as(path).isEqualTo(404);
        }
        assertThat(rawStatus("/api/auth/login/../../partners", null)).isEqualTo(401);
        assertRefused(get("/partners", null), 404, "notFound");
    }

    /** java.net.http may tidy a path; a socket does not. */
    private int rawStatus(String path, String token) throws IOException {
        try (var socket = new Socket("localhost", port)) {
            String authorization = token == null ? "" : "Authorization: Bearer " + token + "\r\n";
            socket.getOutputStream().write(("GET " + path + " HTTP/1.1\r\nHost: x\r\nConnection: close\r\n" + authorization + "\r\n").getBytes());
            return Integer.parseInt(new String(socket.getInputStream().readAllBytes()).split(" ")[1]);
        }
    }

    @Test
    void dropsForwardedHeadersOfTheCaller() throws Exception {
        var seen = json(send(request("/api/partners", APPLICATION.token("s1"))
                .header("X-Forwarded-For", "10.0.0.1").header("X-Forwarded-Host", "evil").header("X-Forwarded-Proto", "https")
                .header("Forwarded", "for=10.0.0.1"))).path("headers");
        assertThat(seen.propertyNames()).noneMatch(name -> name.contains("forwarded"));
    }

    /** AC-6: the address of a sign-in is worth something only when nobody can choose it. */
    @Test
    void saysWhoConnectedAndNotWhatTheCallerClaims() throws Exception {
        var seen = json(send(request("/api/partners", APPLICATION.token("s1"))
                .header("X-Client-Address", "10.0.0.1").header("x-client-address", "10.0.0.2").header("X-Forwarded-For", "10.0.0.3")
                .header("X-Screen", "ANY"))).path("headers");
        assertThat(seen.path("x-client-address")).singleElement().satisfies(address -> assertThat(address.asString()).isIn("127.0.0.1", "0:0:0:0:0:0:0:1"));
        assertThat(seen.path("x-screen").toString()).isEqualTo("[\"ANY\"]");
    }

    @Test
    void continuesTheTraceAndLogsOneLineWithoutSecrets(CapturedOutput output) throws Exception {
        String trace = "4bf92f3577b34da6a3ce929d0e0e4736";
        String token = APPLICATION.token("s1");
        var response = send(request("/api/traced?q=private", token).header("traceparent", "00-" + trace + "-00f067aa0ba902b7-01"));
        assertThat(response.headers().allValues("X-Trace-Id")).containsExactly(trace);
        assertThat(json(response).path("headers").path("traceparent")).singleElement()
                .satisfies(parent -> assertThat(parent.asString()).startsWith("00-" + trace));
        var refused = send(request("/api/traced", null).header("traceparent", "00-" + trace + "-00f067aa0ba902b7-01"));
        assertThat(refused.headers().allValues("X-Trace-Id")).containsExactly(trace);
        // The line is written after the answer has left.
        Thread.sleep(300);
        assertThat(output.getOut().lines().filter(line -> line.contains("GET /api/traced 200")))
                .singleElement().asString().startsWith("{").contains(trace);
        assertThat(output.getAll()).contains("GET /api/traced 401").doesNotContain("private").doesNotContain(token);
    }

    @Test
    void answers504WhenTheApplicationIsTooSlow() throws Exception {
        assertRefused(get("/api/slow", APPLICATION.token("s1")), 504, "unavailable");
    }
}
