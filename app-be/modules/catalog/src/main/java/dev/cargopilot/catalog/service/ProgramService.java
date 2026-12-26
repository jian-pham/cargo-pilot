package dev.cargopilot.catalog.service;

import dev.cargopilot.catalog.dto.NewProgram;
import dev.cargopilot.catalog.dto.ProgramChange;
import dev.cargopilot.catalog.dto.ProgramChanges;
import dev.cargopilot.catalog.dto.SystemProgramResponse;
import java.util.List;

/** The programs that are built, and those that the system administrator added before a release brings them. */
public interface ProgramService {
    /** Then those that the product reserves, as soon as the menu of the product is known. */
    List<SystemProgramResponse> list();

    /** At the end of its group in the standard menu, on, in no package yet, and hidden until that menu shows it. */
    SystemProgramResponse add(NewProgram body);

    /** Names it, or turns it on or off for every company from the next request. The code and the buttons only of one that was added. */
    SystemProgramResponse change(String code, ProgramChange body);

    /** Saves what was changed in the whole table, or nothing. Answers the changed programs, in their order. */
    List<SystemProgramResponse> save(ProgramChanges body);

    /** Only one that was added and that no package has. */
    void delete(String code);
}
