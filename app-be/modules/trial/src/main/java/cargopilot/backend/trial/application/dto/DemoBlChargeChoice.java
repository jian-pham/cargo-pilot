package cargopilot.backend.trial.application.dto;

import cargopilot.backend.trial.domain.model.DemoBlChargeCode;
import cargopilot.backend.trial.domain.model.DemoBlFee;
import cargopilot.backend.trial.domain.model.DemoBlUnit;
import java.util.List;

/**
 * What can be charged, with what it fills in.
 *
 * @param containerUnit when the bill has containers
 * @param looseUnit when it has none
 * @param tables by the names of the lists of a bill, such as agentCharges
 * @param usual whether most bills have it
 * @param fee when a button of its own adds it, else null
 */
public record DemoBlChargeChoice(DemoBlChargeCode code, String name, DemoBlUnit containerUnit, DemoBlUnit looseUnit, String sellRate, String agentRate, String buyRate, String vatPercent,
        List<String> tables, boolean usual, DemoBlFee fee) {}
