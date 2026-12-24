package dev.cargopilot.platform.dto;

import java.util.List;

/**
 * @param version of the options that were compared. It is sent back to confirm
 * @param leftOut places and names, such as "block:list page-size", that the product or the package no longer has. They stay as they are
 */
public record OptionDifferences(int version, List<OptionDifference> differences, List<String> leftOut) {}
