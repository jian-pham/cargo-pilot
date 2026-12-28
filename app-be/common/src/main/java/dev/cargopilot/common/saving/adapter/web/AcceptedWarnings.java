package dev.cargopilot.common.saving.adapter.web;

import java.util.Arrays;
import java.util.Set;
import java.util.stream.Collectors;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;

/** The warnings that the caller saw and passes over: "Accepted-Warnings: 3,creditLimit", a rule by its number and one of the source by its code. A call without a person says the same, or is refused. */
public final class AcceptedWarnings {
    private static final String HEADER = "Accepted-Warnings";

    private AcceptedWarnings() {}

    public static Set<String> ofThisCall() {
        String sent = RequestContextHolder.getRequestAttributes() instanceof ServletRequestAttributes call ? call.getRequest().getHeader(HEADER) : null;
        return sent == null ? Set.of() : Arrays.stream(sent.split(",")).map(String::trim).collect(Collectors.toSet());
    }
}
