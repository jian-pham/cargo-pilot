package cargopilot.backend.common.saving.adapter.web;

import cargopilot.backend.common.saving.port.SeenChoices;
import java.util.Arrays;
import java.util.Map;
import java.util.stream.Collectors;
import org.springframework.stereotype.Component;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;

/** Sent in a header: "Seen-Choices: bl.tax=VAT,bl.number=TYPED". */
@Component
class HeaderChoices implements SeenChoices {
    private static final String HEADER = "Seen-Choices";

    @Override
    public Map<String, String> ofThisCall() {
        String sent = RequestContextHolder.getRequestAttributes() instanceof ServletRequestAttributes call ? call.getRequest().getHeader(HEADER) : null;
        return sent == null ? Map.of() : Arrays.stream(sent.split(",")).map(one -> one.split("=", 2))
                .collect(Collectors.toMap(one -> one[0].trim(), one -> one.length == 1 ? "" : one[1].trim(), (first, second) -> second));
    }
}
