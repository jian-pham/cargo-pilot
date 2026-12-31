package cargopilot.backend.common.security;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import cargopilot.backend.common.history.ActivityAction;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;
import org.junit.jupiter.api.Test;
import org.springframework.core.io.ByteArrayResource;

class AccessRulesTest {
    private static AccessRules rules(String... lines) throws Exception {
        String yaml = "rules:\n" + List.of(lines).stream().map(l -> "  - { " + l + " }\n").collect(Collectors.joining());
        return new AccessRules(AccessRules.read(new ByteArrayResource(yaml.getBytes(StandardCharsets.UTF_8))));
    }

    @Test
    void readsWordsAndPermissions() throws Exception {
        var read = rules("method: GET, path: \"/a/{id}\", access: [\"x:read\", \"y:read\"], program: X", "method: POST, path: /a, access: public").rules();
        assertThat(read.get(0).access()).containsExactly("x:read", "y:read");
        assertThat(read.get(0).key()).isEqualTo("GET /a/{}");
        assertThat(read.get(1).isPublic()).isTrue();
        assertThat(read.get(0).belongsToProgram()).isTrue();
        assertThat(rules("method: GET, path: /a, access: signed-in, program: none").rules().getFirst().belongsToProgram()).isFalse();
        assertThat(rules("method: GET, path: /api/system/a, access: system").rules().getFirst().isSystem()).isTrue();
    }

    @Test
    void refusesPatternsRolesAndGaps() {
        for (String line : new String[] {
            "method: GET, path: \"/api/**\", access: public", "method: GET, path: /a, access: ADMIN",
            "method: GET, path: /a, access: [public, \"x:read\"]", "method: GET, path: /a, access: system",
            "method: GET, path: /api/system/a, access: signed-in, program: none", "method: GET, path: /api/system/a, access: [\"x:read\"], program: X",
            "method: GET, path: /a, access: signed-in", "method: GET, path: /a, access: [\"x:read\"]", "method: GET, path: /a, access: signed-in, program: partner",
            "method: GET, path: /a, access: public, program: X", "method: GET, path: /api/system/a, access: system, program: none", "method: GET, path: /a", "path: /a, access: public"}) {
            assertThatThrownBy(() -> rules(line)).as(line).isInstanceOf(Exception.class);
        }
    }

    @Test
    void readsTheNameOfAnActionAndRefusesOneThatDoesNotExist() throws Exception {
        var read = rules("method: POST, path: /a, access: public, action: SIGN_IN", "method: POST, path: /b, access: public").rules();
        assertThat(read.get(0).action()).isEqualTo(ActivityAction.SIGN_IN);
        assertThat(read.get(1).action()).isNull();
        assertThatThrownBy(() -> rules("method: POST, path: /a, access: public, action: DANCE")).isInstanceOf(Exception.class);
    }

    @Test
    void refusesTwoRulesForOneApi() {
        assertThatThrownBy(() -> rules("method: GET, path: \"/a/{id}\", access: public", "method: GET, path: \"/a/{code}\", access: signed-in, program: none"))
                .hasMessageContaining("two access rules for GET /a/{}");
    }

    @Test
    void namesTheApiThatHasNoRuleAndTheRuleThatHasNoApi() throws Exception {
        var rules = rules("method: GET, path: /a, access: public", "method: GET, path: /gone, access: public");
        assertThatThrownBy(() -> rules.mustMatch(Set.of("GET /a", "PUT /new")))
                .hasMessageContaining("[PUT /new]").hasMessageContaining("[GET /gone]");
    }
}
