package dev.cargopilot.catalog.service;

import dev.cargopilot.catalog.dto.ButtonsChange;
import dev.cargopilot.catalog.dto.ProgramButtonsResponse;

/** Which buttons a program has, what they call and how they look. Which role has which is not said here. */
public interface ProgramButtonService {
    ProgramButtonsResponse buttons(String program);

    /** Saves all of them, or nothing. The starting roles lose those that go. */
    ProgramButtonsResponse change(String program, ButtonsChange body);
}
