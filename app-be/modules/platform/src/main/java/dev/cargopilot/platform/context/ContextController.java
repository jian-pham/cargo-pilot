package dev.cargopilot.platform.context;

import dev.cargopilot.common.web.Envelope;
import java.util.List;
import java.util.Locale;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

/** What the frontend needs to draw the shell: who, which screens (named by the backend), which permissions. */
@RestController
class ContextController {
    record Program(String code, String path, String name) {}

    record Context(String tenant, String loginId, String displayName, List<String> permissions, List<Program> programs) {}

    private final JdbcClient jdbc;

    ContextController(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    @GetMapping("/api/context")
    Envelope<Context> context(JwtAuthenticationToken token, Locale locale) {
        var permissions = token.getAuthorities().stream().map(GrantedAuthority::getAuthority)
                .filter(a -> a.contains(":")).sorted().toList();
        String name = "vi".equals(locale.getLanguage()) ? "name_vi" : "name_en";
        var programs = permissions.isEmpty() ? List.<Program>of()
                : jdbc.sql("select code, path, " + name + " as name from platform.program where permission in (:p) order by sort_order")
                        .param("p", permissions).query(Program.class).list();
        var jwt = token.getToken();
        return Envelope.of(new Context(jwt.getClaimAsString("tenant"), jwt.getSubject(), jwt.getClaimAsString("name"), permissions, programs));
    }
}
