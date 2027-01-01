package cargopilot.backend.trial.application.dto;

import cargopilot.backend.trial.domain.model.DemoBlKind;
import cargopilot.backend.trial.domain.model.DemoBlTerm;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;

/**
 * Amounts, weights and volumes are texts, because a number of JavaScript is a double (ADR 0020).
 *
 * @param choices that count for it, by the name of the option: those it was made with, and those of today
 * @param currency of the company, which all its amounts are in
 */
public record DemoBlResponse(Long id, String number, String masterNumber, String bookingNumber, String customer, String shipper, String consignee, String notifyParty, String agent, String carrier,
        String vessel, String voyage, String receipt, String loading, String discharge, String delivery, LocalDate departure, LocalDate arrival, Integer packages, String weightKg, String volumeCbm, String commodity,
        DemoBlTerm term, DemoBlKind kind, String salesPerson, String issuedAt, LocalDate issuedOn, String marks, String goods, List<Container> containers, List<Charge> charges, List<Cost> costs, String receivable,
        String tax, String payable, String profit, String currency, Map<String, String> choices, int version) {
    public record Container(String number, String type, String seal, Integer packages, String weightKg, String volumeCbm) {}

    public record Charge(String description, String amount, String vatPercent) {}

    public record Cost(String description, String amount) {}
}
