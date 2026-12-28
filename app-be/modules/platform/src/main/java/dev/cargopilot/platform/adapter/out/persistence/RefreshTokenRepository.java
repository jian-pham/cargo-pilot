package dev.cargopilot.platform.adapter.out.persistence;

import dev.cargopilot.common.signin.adapter.persistence.SessionTokenRepository;
import dev.cargopilot.platform.application.port.out.RefreshTokenStore;
import dev.cargopilot.platform.domain.model.RefreshToken;

interface RefreshTokenRepository extends SessionTokenRepository<RefreshToken>, RefreshTokenStore {}
