package dev.cargopilot.common.security;

import java.util.List;

/** Declared as a bean by a module: its paths that need no access token. */
public record PublicPaths(List<String> patterns) {}
