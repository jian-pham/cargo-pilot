package cargopilot.backend.trial.application.dto;

import cargopilot.backend.trial.domain.model.DemoState;
import java.util.List;
import java.util.Map;

/**
 * Amounts are texts, because a number of JavaScript is a double (ADR 0020).
 *
 * @param invoiceNumber null until it is issued
 * @param choices the order was made with, by the name of the option
 * @param tasks that saving it made for the accountant
 */
public record DemoOrderResponse(Long id, String number, DemoState state, String invoiceNumber, String customer, String city, String port, String taxNumber, String currency, String rate, String note, List<Line> lines,
        String net, String tax, String withheld, String total, String localTotal, String localCurrency, long tasks, Map<String, String> choices, int version) {
    public record Line(Long id, String description, String amount, String vatPercent) {}
}
