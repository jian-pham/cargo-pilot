package cargopilot.backend.common.logic;

import java.util.List;

/** Declared as a bean by each module that has logic options, in the order in which they are shown. */
public record ModuleLogic(List<LogicOption<?>> options) {}
