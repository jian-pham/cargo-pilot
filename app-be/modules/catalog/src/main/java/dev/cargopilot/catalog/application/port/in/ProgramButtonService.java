package dev.cargopilot.catalog.application.port.in;

import dev.cargopilot.catalog.application.dto.program.ButtonsChange;
import dev.cargopilot.catalog.application.dto.program.ProgramButtonsResponse;

/** Which buttons a program has, what they call and how they look. Which role has which is not said here. */
public interface ProgramButtonService {
    ProgramButtonsResponse buttons(String program);

    /** Saves all of them, or nothing. The starting roles lose those that go. */
    ProgramButtonsResponse change(String program, ButtonsChange body);
}
