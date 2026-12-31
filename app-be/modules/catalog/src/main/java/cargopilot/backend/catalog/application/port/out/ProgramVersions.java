package cargopilot.backend.catalog.application.port.out;

import cargopilot.backend.catalog.domain.model.Program;

/** The buttons of a program are rows of their own. It gets a new version when only they changed: whoever read the old ones is told. */
public interface ProgramVersions {
    void increase(Program program);
}
