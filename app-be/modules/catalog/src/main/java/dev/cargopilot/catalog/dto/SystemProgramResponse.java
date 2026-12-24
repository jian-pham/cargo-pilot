package dev.cargopilot.catalog.dto;

import java.util.List;

/**
 * A program as the system administrator sees it.
 *
 * @param name in the language of the reader
 * @param sold a package has to have it. Every company has the others
 * @param fixed it cannot be turned off
 * @param packages how many have it
 */
public record SystemProgramResponse(String code, String name, String nameEn, String nameVi, boolean active, boolean fixed, boolean sold, long packages,
        List<ButtonResponse> controls, int version) {}
