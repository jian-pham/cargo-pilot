package dev.cargopilot.platform.context;

import dev.cargopilot.common.web.Envelope;
import dev.cargopilot.common.web.RequestContext;
import java.util.List;
import org.springframework.jdbc.core.simple.JdbcClient;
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
    Envelope<Context> context(RequestContext caller) {
        String name = "vi".equals(caller.locale().getLanguage()) ? "name_vi" : "name_en";
        var programs = caller.permissions().isEmpty() ? List.<Program>of()
                : jdbc.sql("select code, path, " + name + " as name from platform.program where permission in (:p) order by sort_order")
                        .param("p", caller.permissions()).query(Program.class).list();
        return Envelope.of(new Context(caller.tenant(), caller.loginId(), caller.displayName(), caller.permissions(), programs));
    }
}
