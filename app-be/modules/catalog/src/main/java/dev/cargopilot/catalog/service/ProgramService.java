package dev.cargopilot.catalog.service;

import dev.cargopilot.catalog.dto.ProgramChange;
import dev.cargopilot.catalog.dto.SystemProgramResponse;
import java.util.List;
import java.util.Locale;

/** The programs that are built. Releases add them, not administrators. */
public interface ProgramService {
    List<SystemProgramResponse> list(Locale locale);

    /** Names it, or turns it on or off for every company from the next request. */
    SystemProgramResponse change(String code, ProgramChange body, Locale locale);
}
