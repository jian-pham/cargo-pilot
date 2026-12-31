package cargopilot.backend.gateway;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.net.ServerSocket;
import java.net.http.HttpRequest.BodyPublishers;
import java.net.http.HttpResponse;
import java.time.Duration;
import org.junit.jupiter.api.Test;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.testcontainers.containers.GenericContainer;

/** One story in order: the gateway starts alone, the application comes and goes, then Redis hangs, returns and stops. */
class OutageTest extends GatewayTestBase {
    static final GenericContainer<?> REDIS = new GenericContainer<>("redis:7-alpine").withExposedPorts(6379);
    static final StubApplication APPLICATION = new StubApplication();

    @DynamicPropertySource
    static void properties(DynamicPropertyRegistry registry) {
        REDIS.start();
        registry.add("REDIS_HOST", REDIS::getHost);
        registry.add("REDIS_PORT", () -> REDIS.getMappedPort(6379));
        registry.add("BACKEND_URL", () -> "http://localhost:" + APPLICATION.port);
    }

    HttpResponse<String> login() throws Exception {
        return send(request("/api/auth/login", null).POST(BodyPublishers.ofString("{}")));
    }

    void assertRedisIsMissedQuickly(String token) throws Exception {
        for (int i = 0; i < 3; i++) {
            long start = System.nanoTime();
            assertRefused(get("/api/partners", token), 503, "unavailable");
            assertThat(Duration.ofNanos(System.nanoTime() - start)).isLessThan(Duration.ofSeconds(2));
        }
        assertThat(login().statusCode()).isEqualTo(200);
        assertThat(get("/actuator/health", null).statusCode()).isEqualTo(200);
    }

    /** Half a chunked answer and then a closed connection: the caller must see a failure, not a short answer. */
    void assertABrokenAnswerStaysBroken(String token) throws Exception {
        try (var broken = new ServerSocket(APPLICATION.port)) {
            Thread.startVirtualThread(() -> {
                try (var socket = broken.accept()) {
                    socket.getInputStream().read(new byte[8192]);
                    socket.getOutputStream().write(("HTTP/1.1 200 OK\r\nTransfer-Encoding: chunked\r\n\r\n186A0\r\n" + "x".repeat(100_000) + "\r\n").getBytes());
                } catch (IOException e) {
                    throw new UncheckedIOException(e);
                }
            });
            assertThatThrownBy(() -> get("/api/partners", token)).isInstanceOf(IOException.class);
        }
    }

    @Test
    void survivesTheLossOfItsNeighbours() throws Exception {
        String token = APPLICATION.token("s1");
        assertRefused(get("/api/partners", token), 502, "unavailable");
        assertRefused(login(), 502, "unavailable");

        APPLICATION.start();
        assertThat(get("/api/partners", token).statusCode()).isEqualTo(200);
        APPLICATION.stop();
        assertABrokenAnswerStaysBroken(token);
        assertRefused(get("/api/partners", token), 502, "unavailable");
        APPLICATION.start();
        assertThat(get("/api/partners", token).statusCode()).isEqualTo(200);

        REDIS.getDockerClient().pauseContainerCmd(REDIS.getContainerId()).exec();
        assertRedisIsMissedQuickly(token);
        REDIS.getDockerClient().unpauseContainerCmd(REDIS.getContainerId()).exec();
        assertThat(get("/api/partners", token).statusCode()).isEqualTo(200);
        REDIS.stop();
        assertRedisIsMissedQuickly(token);
        APPLICATION.stop();
    }
}
