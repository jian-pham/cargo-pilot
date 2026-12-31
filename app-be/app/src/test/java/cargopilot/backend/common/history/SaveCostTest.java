package cargopilot.backend.common.history;

import static org.assertj.core.api.Assertions.assertThat;

import cargopilot.backend.RunningApplication;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.boot.logging.LogLevel;
import org.springframework.boot.logging.LoggingSystem;

/**
 * What one save costs the caller, one after the other, on this machine. Not a check: numbers of two machines cannot be compared.
 * {@code MEASURE=save ./gradlew :app:test --tests '*SaveCostTest' --rerun}, then read app/build/tmp/save-cost.txt.
 */
@EnabledIfEnvironmentVariable(named = "MEASURE", matches = "save")
class SaveCostTest extends RunningApplication {
    private static final int WARM_UP = 1000;
    private static final int ROUNDS = 5;
    private static final int SAVES = 400;

    @Test
    void measuresOneSave() throws Exception {
        // As outside development, where neither steps nor statements are printed.
        var logging = LoggingSystem.get(getClass().getClassLoader());
        logging.setLogLevel("cargopilot.sql", LogLevel.INFO);
        logging.setLogLevel("cargopilot.flow", LogLevel.INFO);
        try {
            String admin = token("acme", "admin");
            var made = call("POST", "/api/partners", admin, body(0, 0)).body().path("data");
            String path = "/api/partners/" + made.path("id").asLong();
            int version = made.path("version").asInt();
            var text = new StringBuilder();
            for (int round = 0; round <= ROUNDS; round++) {
                var micros = new ArrayList<Long>();
                for (int i = 0; i < (round == 0 ? WARM_UP : SAVES); i++) {
                    long start = System.nanoTime();
                    var reply = call("PUT", path, admin, body(version + 1, version));
                    micros.add((System.nanoTime() - start) / 1000);
                    assertThat(reply.status()).isEqualTo(200);
                    version = reply.body().path("data").path("version").asInt();
                }
                micros.sort(null);
                text.append(round == 0 ? "warm-up" : "round " + round).append(": median ").append(micros.get(micros.size() / 2) / 1000.0)
                        .append(" ms, 95% below ").append(micros.get(micros.size() * 95 / 100) / 1000.0).append(" ms\n");
            }
            Files.writeString(Path.of("build/tmp/save-cost.txt"), text);
        } finally {
            logging.setLogLevel("cargopilot.sql", LogLevel.DEBUG);
            logging.setLogLevel("cargopilot.flow", LogLevel.DEBUG);
        }
    }

    private static String body(int number, int version) {
        return "{\"code\":\"SAVE-COST\",\"name\":\"Name %d\",\"address\":\"Street %d\",\"active\":true,\"version\":%d}".formatted(number, number, version);
    }
}
