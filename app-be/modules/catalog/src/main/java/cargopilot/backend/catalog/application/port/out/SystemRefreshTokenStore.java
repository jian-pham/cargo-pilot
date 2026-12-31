package cargopilot.backend.catalog.application.port.out;

import cargopilot.backend.catalog.domain.model.SystemRefreshToken;
import cargopilot.backend.common.signin.port.SessionTokenStore;

public interface SystemRefreshTokenStore extends SessionTokenStore<SystemRefreshToken> {}
