package dev.cargopilot.catalog.repository;

import dev.cargopilot.catalog.entity.SystemRefreshToken;
import dev.cargopilot.common.signin.SessionTokenRepository;

public interface SystemRefreshTokenRepository extends SessionTokenRepository<SystemRefreshToken> {}
