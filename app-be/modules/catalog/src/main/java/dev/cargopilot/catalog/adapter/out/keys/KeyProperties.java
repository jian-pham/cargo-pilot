package dev.cargopilot.catalog.adapter.out.keys;

import java.nio.file.Path;
import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * @param directory holds {id}.public.der and {id}.private.der for each key pair. Never the directory of the token keys
 * @param currentId the pair that encrypts new passwords; the others only decrypt the rows that name them
 * @param generate development only: create the current pair when it does not exist
 */
@ConfigurationProperties("cargopilot.catalog.keys")
public record KeyProperties(Path directory, String currentId, boolean generate) {}
