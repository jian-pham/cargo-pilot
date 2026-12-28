package dev.cargopilot.trial.application.dto;

import dev.cargopilot.trial.domain.model.RateDateFrom;
import dev.cargopilot.trial.domain.model.VatWay;

/** What counts for a new bill, so that the form asks for what is needed. */
public record BillStart(VatWay vatWay, RateDateFrom rateDateFrom, String localCurrency) {}
