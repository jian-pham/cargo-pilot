package dev.cargopilot.catalog.application.port.out;

import dev.cargopilot.catalog.domain.model.SystemRefreshToken;
import dev.cargopilot.common.signin.port.SessionTokenStore;

public interface SystemRefreshTokenStore extends SessionTokenStore<SystemRefreshToken> {}
