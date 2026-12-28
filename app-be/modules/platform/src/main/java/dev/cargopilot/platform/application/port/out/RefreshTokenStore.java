package dev.cargopilot.platform.application.port.out;

import dev.cargopilot.common.signin.port.SessionTokenStore;
import dev.cargopilot.platform.domain.model.RefreshToken;

public interface RefreshTokenStore extends SessionTokenStore<RefreshToken> {}
