package cargopilot.backend.common.security;

import java.util.Set;
import java.util.stream.Collectors;
import org.springframework.stereotype.Component;

/** The rights that a call of the running version asks for. Nobody may enter one as something new, or it would hand out that call. */
@Component
public class KnownRights {
    private final Set<String> codes;

    KnownRights(AccessRules rules) {
        this.codes = rules.rules().stream().flatMap(rule -> rule.access().stream()).collect(Collectors.toUnmodifiableSet());
    }

    public boolean contains(String code) {
        return codes.contains(code);
    }
}
