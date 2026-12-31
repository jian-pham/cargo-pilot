package cargopilot.backend.platform.application.dto.option;

import java.util.List;

/**
 * @param version of the options that were compared. It is sent back to confirm
 * @param leftOut places and names, such as "block:list page-size", that the product or the package no longer has. They stay as they
 *     are. Of an option with parts only the part is left out: "MDM_CMP_PTN columns: fax"
 */
public record OptionDifferences(int version, List<OptionDifference> differences, List<String> leftOut) {}
