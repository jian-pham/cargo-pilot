package cargopilot.backend.platform.application.port.out;

import cargopilot.backend.common.signin.port.SessionTokenStore;
import cargopilot.backend.platform.domain.model.RefreshToken;

public interface RefreshTokenStore extends SessionTokenStore<RefreshToken> {}
