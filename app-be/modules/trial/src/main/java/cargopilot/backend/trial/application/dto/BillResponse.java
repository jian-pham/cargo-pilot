package cargopilot.backend.trial.application.dto;

import cargopilot.backend.common.time.UserTime;
import cargopilot.backend.trial.domain.model.RateDateFrom;
import cargopilot.backend.trial.domain.model.VatWay;
import java.time.LocalDate;
import java.util.List;

/** Amounts are texts, because a number of JavaScript is a double (ADR 0020). */
public record BillResponse(Long id, String number, Long customerId, String customerCode, String customerName, LocalDate billDate, LocalDate departureDate, String currency,
        String rate, RateDateFrom rateDateFrom, LocalDate rateDate, VatWay vatWay, List<Line> lines, List<Vat> vatLines, String net, String vat, String total, String localTotal,
        String localCurrency, int version, String createdBy, UserTime createdAt, String updatedBy, UserTime updatedAt) {
    public record Line(String description, String amount, String vatPercent) {}

    /** @param percent null when the line is about more than one, or was typed */
    public record Vat(String percent, String base, String amount) {}
}
