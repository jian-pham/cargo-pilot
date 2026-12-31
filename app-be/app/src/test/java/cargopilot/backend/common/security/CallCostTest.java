package cargopilot.backend.common.security;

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
 * What a short call costs, one after the other, on this machine: opening one partner. Not a check: numbers of two machines cannot
 * be compared. {@code MEASURE=call ./gradlew :app:test --tests '*CallCostTest' --rerun}, then read app/build/tmp/call-cost.txt.
 */
@EnabledIfEnvironmentVariable(named = "MEASURE", matches = "call")
class CallCostTest extends RunningApplication {
    private static final int WARM_UP = 3000;
    private static final int ROUNDS = 5;
    private static final int CALLS = 1500;

    @Test
    void measuresOneCall() throws Exception {
        // As outside development, where neither steps nor statements are printed.
        var logging = LoggingSystem.get(getClass().getClassLoader());
        logging.setLogLevel("cargopilot.sql", LogLevel.INFO);
        logging.setLogLevel("cargopilot.flow", LogLevel.INFO);
        try {
            var text = new StringBuilder();
            for (String user : new String[] {"viewer", "admin"}) {
                String token = token("acme", user);
                String path = "/api/partners/" + call("GET", "/api/partners?q=SEALINE", token, null).body().path("data").get(0).path("id").asLong();
                for (int round = 0; round <= ROUNDS; round++) {
                    var micros = new ArrayList<Long>();
                    for (int i = 0; i < (round == 0 ? WARM_UP : CALLS); i++) {
                        long start = System.nanoTime();
                        int status = call("GET", path, token, null).status();
                        micros.add((System.nanoTime() - start) / 1000);
                        assertThat(status).isEqualTo(200);
                    }
                    micros.sort(null);
                    text.append(user).append(round == 0 ? " warm-up" : " round " + round).append(": median ").append(micros.get(micros.size() / 2) / 1000.0)
                            .append(" ms, 95% below ").append(micros.get(micros.size() * 95 / 100) / 1000.0).append(" ms\n");
                }
            }
            Files.writeString(Path.of("build/tmp/call-cost.txt"), text);
        } finally {
            logging.setLogLevel("cargopilot.sql", LogLevel.DEBUG);
            logging.setLogLevel("cargopilot.flow", LogLevel.DEBUG);
        }
    }
}
