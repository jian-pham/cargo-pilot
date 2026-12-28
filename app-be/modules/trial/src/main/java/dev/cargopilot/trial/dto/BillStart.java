package dev.cargopilot.trial.dto;

import dev.cargopilot.trial.constant.RateDateFrom;
import dev.cargopilot.trial.constant.VatWay;

/** What counts for a new bill, so that the form asks for what is needed. */
public record BillStart(VatWay vatWay, RateDateFrom rateDateFrom, String localCurrency) {}
