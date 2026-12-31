package cargopilot.backend.platform.application.dto.option;

import java.util.List;

/** @param place where a value for all of the subject is kept: block:list, or the code of a screen for what only that screen has */
public record OptionSubjectResponse(String place, String label, List<OptionResponse> options) {}
