package cargopilot.backend.platform.adapter.out.persistence;

import cargopilot.backend.common.signin.adapter.persistence.SessionTokenRepository;
import cargopilot.backend.platform.application.port.out.RefreshTokenStore;
import cargopilot.backend.platform.domain.model.RefreshToken;

interface RefreshTokenRepository extends SessionTokenRepository<RefreshToken>, RefreshTokenStore {}
