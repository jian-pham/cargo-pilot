package cargopilot.backend.catalog.application.dto.tenant;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/**
 * How to open a company's database, as an administrator enters it. The parts are checked one by one and there is no
 * free JDBC address: its parameters can load classes, or switch encryption off, unnoticed.
 */
public record DatabaseConnection(
        @NotNull @Size(max = 253) @Pattern(regexp = "[A-Za-z0-9][A-Za-z0-9.-]*") String host,
        @Min(1) @Max(65535) int port,
        @NotNull @Size(max = 63) @Pattern(regexp = NAME) String databaseName,
        @NotNull @Size(max = 63) @Pattern(regexp = NAME) String username,
        // RSA with this key size and padding takes 318 bytes, and a character has three at most, or four in two chars.
        @NotBlank @Size(max = 100) String password,
        @Min(1) @Max(50) int poolSize) {
    private static final String NAME = "[A-Za-z0-9_][A-Za-z0-9_-]*";

    /** A record prints every field by itself; the password must not reach a log that way. */
    @Override
    public String toString() {
        return username + "@" + host + ":" + port + "/" + databaseName;
    }
}
