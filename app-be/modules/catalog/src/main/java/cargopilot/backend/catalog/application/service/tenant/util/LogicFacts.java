package cargopilot.backend.catalog.application.service.tenant.util;

import java.util.Map;
import java.util.stream.Collectors;

/** @param logic such as "bill.credit-limit=50000, bill.vat=PER_RATE". Empty while the company follows the product */
public record LogicFacts(String logic) {
    public static LogicFacts of(Map<String, String> chosen) {
        return new LogicFacts(chosen.entrySet().stream().sorted(Map.Entry.comparingByKey()).map(one -> one.getKey() + "=" + one.getValue()).collect(Collectors.joining(", ")));
    }
}
