package cargopilot.backend.common.security;

import static org.assertj.core.api.Assertions.assertThat;

import java.nio.file.Files;
import java.nio.file.Path;
import java.util.regex.Pattern;
import org.junit.jupiter.api.Test;

/** Load and penetration tests start from the list in the documentation, so an API missing there would go untested. */
class ApiListTest {
    private static final Pattern ROW = Pattern.compile("(?m)^\\| (GET|POST|PUT|PATCH|DELETE) \\| `([^`]+)` \\| ([^|]+?) \\|");

    @Test
    void theDocumentListsEveryApiWithItsAccess() throws Exception {
        var written = ROW.matcher(Files.readString(Path.of("../../app-document/02-design/api.md"))).results()
                .map(row -> row.group(1) + " " + row.group(2) + " " + row.group(3).replace("`", "")).toList();
        var real = AccessRules.load().rules().stream()
                .map(rule -> rule.method() + " " + rule.path() + " " + String.join(", ", rule.access())).toList();
        assertThat(written).containsExactlyInAnyOrderElementsOf(real);
    }
}
