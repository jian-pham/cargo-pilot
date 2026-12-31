package cargopilot.backend.trial.application.dto;

import cargopilot.backend.trial.domain.model.RateDateFrom;
import cargopilot.backend.trial.domain.model.VatWay;

/** What counts for a new bill, so that the form asks for what is needed. */
public record BillStart(VatWay vatWay, RateDateFrom rateDateFrom, String localCurrency) {}
