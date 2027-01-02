package cargopilot.backend;

import static org.assertj.core.api.Assertions.assertThat;

import cargopilot.backend.common.tenancy.TenantContext;
import com.nimbusds.jose.JOSEObjectType;
import com.nimbusds.jose.JWSAlgorithm;
import com.nimbusds.jose.JWSHeader;
import com.nimbusds.jose.crypto.RSASSASigner;
import com.nimbusds.jose.jwk.RSAKey;
import com.nimbusds.jwt.JWTClaimsSet;
import com.nimbusds.jwt.SignedJWT;
import java.io.IOException;
import java.io.UncheckedIOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.file.Files;
import java.nio.file.Path;
import java.security.GeneralSecurityException;
import java.security.KeyPair;
import java.security.KeyPairGenerator;
import java.security.interfaces.RSAPublicKey;
import java.time.Instant;
import java.util.Date;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.testcontainers.containers.GenericContainer;
import org.testcontainers.postgresql.PostgreSQLContainer;
import org.testcontainers.utility.MountableFile;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

/**
 * The application over real HTTP with one real PostgreSQL, and one real Redis, started once in each test process. Keep every
 * property here: a class with its own would start a second application. The broker is absent on purpose.
 */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT, properties = {
    // Logging starts before the dynamic properties exist, so its settings are here. The libraries that see a
    // database password are at their most talkative: a leak would show.
    // The companies whose tests sign in as a user of the samples. Every other one starts empty.
    "cargopilot.migration.sample-tenants=acme,globex,initech,umbrella,hooli,soylent,stark,oscorp,"
            + "bundled,upgraded,lapsed,expired,titled,twofold-ca,twofold-mx,paused,grouped-a,broken,roled,rolelapsed,peopled,userlapsed,lastone,officelapsed,"
            + "menuown,menulapsed,addedto,addednot",
    // One more than the product has, so that nothing in the code or the databases can count on two.
    "cargopilot.languages.supported[0].code=en", "cargopilot.languages.supported[0].name=English",
    "cargopilot.languages.supported[1].code=vi", "cargopilot.languages.supported[1].name=Tiếng Việt",
    "cargopilot.languages.supported[2].code=ja", "cargopilot.languages.supported[2].name=日本語",
    "logging.file.name=build/tmp/app-under-test-${org.gradle.test.worker:0}.log",
    "logging.level.com.zaxxer.hikari=DEBUG",
    "logging.level.org.flywaydb=DEBUG"
})
@ActiveProfiles("dev")
public abstract class RunningApplication {
    public static final PostgreSQLContainer DB = new PostgreSQLContainer("postgres:17-alpine")
            .withUsername("cargopilot").withPassword("cargopilot")
            .withCopyFileToContainer(MountableFile.forHostPath("../docker/init-databases.sql"), "/docker-entrypoint-initdb.d/init.sql");

    public static final GenericContainer<?> REDIS = new GenericContainer<>("redis:7-alpine").withExposedPorts(6379);

    /** The log of this process, from the first line of the start. Several processes run tests at once. */
    protected static final Path LOG = Path.of("build/tmp/app-under-test-" + System.getProperty("org.gradle.test.worker", "0") + ".log");

    private static final Path KEYS = newDirectory();

    /** Signed tokens until it was replaced: the application under test has its public file only. */
    protected static final KeyPair RETIRED_KEY = retiredKey();

    private static KeyPair retiredKey() {
        try {
            var generator = KeyPairGenerator.getInstance("RSA");
            generator.initialize(2048);
            var pair = generator.generateKeyPair();
            Files.write(Files.createDirectories(KEYS.resolve("jwt")).resolve("retired.public.der"), pair.getPublic().getEncoded());
            return pair;
        } catch (IOException | GeneralSecurityException e) {
            throw new IllegalStateException(e);
        }
    }

    private static Path newDirectory() {
        try {
            Files.deleteIfExists(LOG);
            return Files.createTempDirectory(Files.createDirectories(Path.of("build/tmp")), "app-under-test");
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }

    @DynamicPropertySource
    static void properties(DynamicPropertyRegistry registry) {
        DB.start();
        REDIS.start();
        registry.add("REDIS_HOST", REDIS::getHost);
        registry.add("REDIS_PORT", () -> REDIS.getMappedPort(6379));
        registry.add("DB_HOST", () -> DB.getHost() + ":" + DB.getMappedPort(5432));
        registry.add("BROKER_HOST", () -> "broker.invalid");
        registry.add("cargopilot.jwt.key-directory", () -> KEYS.resolve("jwt").toString());
        registry.add("cargopilot.catalog.keys.directory", () -> KEYS.resolve("tenant-db-keys").toString());
        registry.add("cargopilot.catalog.pools.connect-timeout", () -> "3s");
        registry.add("cargopilot.catalog.pools.retry-delay", () -> "500ms");
    }

    protected record Reply(int status, JsonNode body) {}

    @LocalServerPort
    protected int port;

    @Autowired
    protected JsonMapper json;

    @Autowired
    private JdbcClient database;

    protected final HttpClient http = HttpClient.newHttpClient();

    protected Reply call(String method, String path, String token, String body) throws Exception {
        return callAt(port, method, path, token, body);
    }

    /** The same call, to a server on another port. */
    protected Reply callAt(int port, String method, String path, String token, String body) throws Exception {
        return callAt(port, method, path, token, body, Map.of());
    }

    protected Reply callAt(int port, String method, String path, String token, String body, Map<String, String> headers) throws Exception {
        var request = HttpRequest.newBuilder(URI.create("http://localhost:" + port + path)).header("Content-Type", "application/json")
                .method(method, body == null ? HttpRequest.BodyPublishers.noBody() : HttpRequest.BodyPublishers.ofString(body));
        if (token != null) {
            request.header("Authorization", "Bearer " + token);
        }
        if (method.equals("POST") && !headers.containsKey("Idempotency-Key")) {
            request.header("Idempotency-Key", UUID.randomUUID().toString());
        }
        headers.forEach(request::header);
        var response = http.send(request.build(), HttpResponse.BodyHandlers.ofString());
        return new Reply(response.statusCode(), json.readTree(response.body().isEmpty() ? "null" : response.body()));
    }

    protected Reply tryLogin(String tenant, String user, String password) throws Exception {
        return call("POST", "/api/auth/login", null, "{\"tenant\":\"%s\",\"loginId\":\"%s\",\"password\":\"%s\"}".formatted(tenant, user, password));
    }

    protected JsonNode login(String tenant, String user) throws Exception {
        var reply = tryLogin(tenant, user, "cargopilot");
        assertThat(reply.status()).isEqualTo(200);
        return reply.body().path("data");
    }

    /** An access token of a system administrator, signed here: it needs no account. */
    protected static String systemToken(String loginId) throws Exception {
        var claims = new JWTClaimsSet.Builder().issuer("cargopilot").audience("cargopilot-system").subject(loginId).jwtID(UUID.randomUUID().toString())
                .claim("client_id", "cargopilot-web").claim("sid", UUID.randomUUID().toString()).claim("name", loginId + " name")
                .issueTime(new Date()).expirationTime(Date.from(Instant.now().plusSeconds(900))).build();
        return sign(new RSAKey.Builder((RSAPublicKey) RETIRED_KEY.getPublic()).privateKey(RETIRED_KEY.getPrivate()).keyIDFromThumbprint().build(), claims);
    }

    /**
     * A user of the company with exactly these rights, in an office with this clock, and a token for them. Calling it again
     * changes that user. The token itself names no office and no rights that count.
     */
    protected String userWith(String tenant, String loginId, String zone, String... permissions) throws Exception {
        TenantContext.call(tenant, () -> {
            String office = "T" + Integer.toHexString(zone.hashCode());
            database.sql("insert into platform.office (code, name, time_zone) values (?, 'x', ?) on conflict do nothing").params(office, zone).update();
            database.sql("""
                    insert into platform.app_user (login_id, display_name, office_code) values (?, ?, ?)
                    on conflict (login_id) do update set office_code = excluded.office_code""").params(loginId, loginId + " name", office).update();
            database.sql("insert into platform.role (code, name) values (?, 'x') on conflict do nothing").param(loginId).update();
            database.sql("delete from platform.role_permission where role_code = ?").param(loginId).update();
            for (String permission : permissions) {
                database.sql("insert into platform.role_permission values (?, ?)").params(loginId, permission).update();
            }
            return database.sql("""
                    insert into platform.user_role (user_id, role_id) select u.id, r.id from platform.app_user u, platform.role r
                    where u.login_id = :login and r.code = :login on conflict do nothing""").param("login", loginId).update();
        });
        return tokenFor(tenant, loginId, "claimed:right");
    }

    /** Signed here, for a user who may not exist. */
    protected static String tokenFor(String tenant, String loginId, String... claimed) throws Exception {
        var claims = new JWTClaimsSet.Builder().issuer("cargopilot").audience("cargopilot-api").subject(loginId).jwtID(UUID.randomUUID().toString())
                .claim("client_id", "cargopilot-web").claim("sid", UUID.randomUUID().toString()).claim("name", loginId + " name").claim("tenant", tenant)
                .claim("office", "OLD").claim("zoneinfo", "UTC").claim("permissions", List.of(claimed))
                .issueTime(new Date()).expirationTime(Date.from(Instant.now().plusSeconds(900))).build();
        return sign(new RSAKey.Builder((RSAPublicKey) RETIRED_KEY.getPublic()).privateKey(RETIRED_KEY.getPrivate()).keyIDFromThumbprint().build(), claims);
    }

    protected static String sign(RSAKey key, JWTClaimsSet claims) throws Exception {
        var jwt = new SignedJWT(new JWSHeader.Builder(JWSAlgorithm.RS256).type(new JOSEObjectType("at+jwt")).keyID(key.getKeyID()).build(), claims);
        jwt.sign(new RSASSASigner(key));
        return jwt.serialize();
    }

    protected String token(String tenant, String user) throws Exception {
        return login(tenant, user).path("accessToken").asString();
    }
}
