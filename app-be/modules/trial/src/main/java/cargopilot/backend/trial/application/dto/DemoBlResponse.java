package cargopilot.backend.trial.application.dto;

import cargopilot.backend.trial.domain.model.DemoBlChargeCode;
import cargopilot.backend.trial.domain.model.DemoBlKind;
import cargopilot.backend.trial.domain.model.DemoBlSide;
import cargopilot.backend.trial.domain.model.DemoBlTerm;
import cargopilot.backend.trial.domain.model.DemoBlUnit;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;

/**
 * Amounts, weights and volumes are texts, because a number of JavaScript is a double (ADR 0020).
 *
 * @param choices that count for it, by the name of the option: those it was made with, and those of today
 * @param currency of the company, which its sums are in, and the local amount of each line
 */
public record DemoBlResponse(Long id, String number, String masterNumber, String bookingNumber, String customer, String shipper, String consignee, String notifyParty, String agent, String carrier,
        String vessel, String voyage, String receipt, String loading, String discharge, String delivery, LocalDate departure, LocalDate arrival, Integer packages, String weightKg, String volumeCbm, String commodity,
        DemoBlTerm term, DemoBlKind kind, String salesPerson, String issuedAt, LocalDate issuedOn, String marks, String goods, List<Container> containers, List<Freight> charges,
        List<Freight> agentCharges, List<Freight> costs, String receivable, String tax, String agentBalance, String payable, String profit, String currency, Map<String, String> choices, int version) {
    public record Container(String number, String type, String seal, Integer packages, String weightKg, String volumeCbm) {}

    /** @param amount in the currency of the line. @param localAmount in that of the company */
    public record Freight(DemoBlChargeCode code, String name, String party, DemoBlSide side, DemoBlUnit unit, String containerType, DemoBlTerm term, String currency, String rate, String quantity,
            String exchangeRate, LocalDate exchangeDay, String vatPercent, String amount, String localAmount) {}
}
