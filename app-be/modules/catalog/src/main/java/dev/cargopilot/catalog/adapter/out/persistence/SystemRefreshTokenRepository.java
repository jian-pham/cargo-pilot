package dev.cargopilot.catalog.adapter.out.persistence;

import dev.cargopilot.catalog.application.port.out.SystemRefreshTokenStore;
import dev.cargopilot.catalog.domain.model.SystemRefreshToken;
import dev.cargopilot.common.signin.adapter.persistence.SessionTokenRepository;

interface SystemRefreshTokenRepository extends SessionTokenRepository<SystemRefreshToken>, SystemRefreshTokenStore {}
