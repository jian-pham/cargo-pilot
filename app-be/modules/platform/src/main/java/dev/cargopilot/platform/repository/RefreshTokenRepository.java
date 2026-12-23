package dev.cargopilot.platform.repository;

import dev.cargopilot.common.signin.SessionTokenRepository;
import dev.cargopilot.platform.entity.RefreshToken;

public interface RefreshTokenRepository extends SessionTokenRepository<RefreshToken> {}
