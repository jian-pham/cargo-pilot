package dev.cargopilot.common.security;

import dev.cargopilot.common.history.ActivityAction;
import dev.cargopilot.common.security.config.SecurityConfig;
import jakarta.servlet.http.HttpServletRequest;
import java.util.List;
import java.util.Optional;
import org.springframework.security.web.servlet.util.matcher.PathPatternRequestMatcher;
import org.springframework.stereotype.Component;

/** Which API a request means, found as SecurityConfig finds its rule. Known before anybody checked the caller, so also for refused ones. */
@Component
public class CalledApis {
    /**
     * @param path as the rule writes it, such as /api/partners/{id}
     * @param action the one the rule names, or null
     * @param recordId the value of {id}, when the path has one variable and it is a number
     * @param recordCode the same, when it is not a number
     */
    public record Api(String path, ActivityAction action, boolean ofSystem, Long recordId, String recordCode) {}

    private record Known(AccessRule rule, PathPatternRequestMatcher matcher) {}

    private final List<Known> known;

    CalledApis(AccessRules rules) {
        var matchers = PathPatternRequestMatcher.withDefaults();
        known = rules.rules().stream().map(rule -> new Known(rule, matchers.matcher(rule.method(), rule.path()))).toList();
    }

    public Optional<Api> find(HttpServletRequest request) {
        for (Known api : known) {
            var match = api.matcher().matcher(request);
            if (match.isMatch()) {
                var rule = api.rule();
                String value = match.getVariables().size() == 1 ? match.getVariables().values().iterator().next() : null;
                boolean number = value != null && value.matches("\\d{1,18}");
                return Optional.of(new Api(rule.path(), rule.action(), rule.isSystem(), number ? Long.valueOf(value) : null, number ? null : value));
            }
        }
        return Optional.empty();
    }
}
