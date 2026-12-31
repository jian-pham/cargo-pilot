package cargopilot.backend.trial.application.dto;

import java.util.List;
import java.util.Map;

/**
 * Amounts are texts, because a number of JavaScript is a double (ADR 0020).
 *
 * @param choices the order was made with, by the name of the option
 * @param tasks that saving it made for the accountant
 */
public record DemoOrderResponse(Long id, String number, String customer, String city, String port, String taxNumber, String currency, String rate, String note, List<BillResponse.Line> lines,
        String net, String tax, String withheld, String total, String localTotal, String localCurrency, long tasks, Map<String, String> choices, int version) {}
