package cargopilot.backend.common.saving.adapter.web;

import cargopilot.backend.common.saving.port.AcceptedWarnings;
import java.util.Arrays;
import java.util.Set;
import java.util.stream.Collectors;
import org.springframework.stereotype.Component;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;

/** Sent in a header: "Accepted-Warnings: 3,creditLimit". */
@Component
class HeaderWarnings implements AcceptedWarnings {
    private static final String HEADER = "Accepted-Warnings";

    @Override
    public Set<String> ofThisCall() {
        String sent = RequestContextHolder.getRequestAttributes() instanceof ServletRequestAttributes call ? call.getRequest().getHeader(HEADER) : null;
        return sent == null ? Set.of() : Arrays.stream(sent.split(",")).map(String::trim).collect(Collectors.toSet());
    }
}
