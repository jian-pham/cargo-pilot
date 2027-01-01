package cargopilot.backend.catalog.application.service.tenant.util;

import cargopilot.backend.catalog.domain.model.Tenant;
import java.util.Map;
import java.util.stream.Collectors;
import java.util.stream.Stream;

/** @param logic such as "bill.vat=PER_RATE, order of demo order=demo.currency > demo.tax". Empty while the company follows the product */
public record LogicFacts(String logic) {
    public static LogicFacts of(Tenant tenant) {
        var chosen = tenant.getLogic().entrySet().stream().sorted(Map.Entry.comparingByKey()).map(one -> one.getKey() + "=" + one.getValue());
        var orders = tenant.getStepOrders().entrySet().stream().sorted(Map.Entry.comparingByKey()).map(one -> "order of " + one.getKey() + "=" + String.join(" > ", one.getValue()));
        return new LogicFacts(Stream.concat(chosen, orders).collect(Collectors.joining(", ")));
    }
}
