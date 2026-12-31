package cargopilot.backend.gateway;

import com.nimbusds.jose.JOSEObjectType;
import com.nimbusds.jose.JWSAlgorithm;
import com.nimbusds.jose.JWSHeader;
import com.nimbusds.jose.JWSSigner;
import com.nimbusds.jose.crypto.RSASSASigner;
import com.nimbusds.jose.jwk.JWKSet;
import com.nimbusds.jose.jwk.RSAKey;
import com.nimbusds.jose.jwk.gen.RSAKeyGenerator;
import com.nimbusds.jwt.JWTClaimsSet;
import com.nimbusds.jwt.SignedJWT;
import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpServer;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.UncheckedIOException;
import java.net.InetSocketAddress;
import java.net.ServerSocket;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Date;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.Executors;
import java.util.function.Consumer;
import java.util.zip.GZIPOutputStream;
import tools.jackson.databind.json.JsonMapper;

/** Stands in for the application: publishes keys, signs tokens and echoes what it was sent. */
class StubApplication {
    final int port;
    final List<RSAKey> keys = new ArrayList<>(List.of(newKey("first")));
    private HttpServer server;

    StubApplication() {
        try (var free = new ServerSocket(0)) {
            port = free.getLocalPort();
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }

    void start() {
        try {
            server = HttpServer.create(new InetSocketAddress("127.0.0.1", port), 0);
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
        server.setExecutor(Executors.newVirtualThreadPerTaskExecutor());
        server.createContext("/.well-known/jwks.json", x -> answer(x, 200, new JWKSet(new ArrayList<>(keys)).toString().getBytes()));
        server.createContext("/", this::echo);
        server.start();
    }

    void stop() {
        server.stop(0);
    }

    private void echo(HttpExchange x) throws IOException {
        String path = x.getRequestURI().getPath();
        if (path.equals("/api/slow")) {
            try {
                Thread.sleep(4000);
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
            }
        }
        var headers = new HashMap<String, List<String>>();
        x.getRequestHeaders().forEach((name, values) -> headers.put(name.toLowerCase(), values));
        byte[] body = JsonMapper.shared().writeValueAsBytes(Map.of(
                "method", x.getRequestMethod(), "uri", x.getRequestURI().toString(), "headers", headers,
                "body", new String(x.getRequestBody().readAllBytes(), StandardCharsets.UTF_8)));
        if (path.equals("/api/zipped")) {
            var zipped = new ByteArrayOutputStream();
            try (var out = new GZIPOutputStream(zipped)) {
                out.write(body);
            }
            body = zipped.toByteArray();
            x.getResponseHeaders().set("Content-Encoding", "gzip");
        }
        String trace = x.getRequestHeaders().getFirst("traceparent");
        x.getResponseHeaders().set("X-Trace-Id", trace == null ? "none" : trace.split("-")[1]);
        x.getResponseHeaders().set("X-Own", "kept");
        answer(x, path.equals("/api/refused") ? 409 : 200, body);
    }

    private static void answer(HttpExchange x, int status, byte[] body) throws IOException {
        x.getResponseHeaders().set("Content-Type", "application/json");
        x.sendResponseHeaders(status, body.length);
        x.getResponseBody().write(body);
        x.close();
    }

    static RSAKey newKey(String id) {
        try {
            return new RSAKeyGenerator(2048).keyID(id).generate();
        } catch (Exception e) {
            throw new IllegalStateException(e);
        }
    }

    static JWTClaimsSet.Builder claims(String session) {
        return new JWTClaimsSet.Builder().issuer("cargopilot").audience("cargopilot-api").subject("admin")
                .claim("tenant", "acme").claim("sid", session)
                .issueTime(new Date()).expirationTime(Date.from(Instant.now().plusSeconds(900)));
    }

    String token(String session) throws Exception {
        return token(session, claims -> {});
    }

    String token(String session, Consumer<JWTClaimsSet.Builder> change) throws Exception {
        var claims = claims(session);
        change.accept(claims);
        return sign(JWSAlgorithm.RS256, "at+jwt", keys.getFirst().getKeyID(), new RSASSASigner(keys.getFirst()), claims.build());
    }

    static String sign(JWSAlgorithm algorithm, String type, String key, JWSSigner signer, JWTClaimsSet claims) throws Exception {
        var jwt = new SignedJWT(new JWSHeader.Builder(algorithm).type(new JOSEObjectType(type)).keyID(key).build(), claims);
        jwt.sign(signer);
        return jwt.serialize();
    }
}
