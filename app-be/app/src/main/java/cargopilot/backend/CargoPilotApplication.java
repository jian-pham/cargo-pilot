package cargopilot.backend;

import java.util.Arrays;
import java.util.Map;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.ConfigurationPropertiesScan;
import org.springframework.core.env.MapPropertySource;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@ConfigurationPropertiesScan
@EnableScheduling
public class CargoPilotApplication {
    /** Runs one command, AdministratorCommand of the catalog, and ends. */
    private static final String COMMAND = "--create-administrator";

    public static void main(String[] args) {
        if (Arrays.stream(args).noneMatch(arg -> arg.equals(COMMAND) || arg.startsWith(COMMAND + "="))) {
            SpringApplication.run(CargoPilotApplication.class, args);
            return;
        }
        // No port is opened, so it runs beside the application that serves.
        var application = new SpringApplication(CargoPilotApplication.class);
        application.addInitializers(context -> context.getEnvironment().getPropertySources()
                .addFirst(new MapPropertySource("command", Map.of("server.port", "-1"))));
        System.exit(SpringApplication.exit(application.run(args)));
    }
}
