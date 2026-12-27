package dev.cargopilot.common.saving;

import java.util.Arrays;
import java.util.Set;
import java.util.stream.Collectors;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;

/** The rules that the caller was warned by and passes over: "Accepted-Warnings: 3,7". A call without a person says the same, or is refused. */
final class AcceptedWarnings {
    private static final String HEADER = "Accepted-Warnings";

    private AcceptedWarnings() {}

    static Set<String> ofThisCall() {
        String sent = RequestContextHolder.getRequestAttributes() instanceof ServletRequestAttributes call ? call.getRequest().getHeader(HEADER) : null;
        return sent == null ? Set.of() : Arrays.stream(sent.split(",")).map(String::trim).collect(Collectors.toSet());
    }
}
