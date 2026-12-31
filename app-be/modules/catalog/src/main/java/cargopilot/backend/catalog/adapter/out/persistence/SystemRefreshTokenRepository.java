package cargopilot.backend.catalog.adapter.out.persistence;

import cargopilot.backend.catalog.application.port.out.SystemRefreshTokenStore;
import cargopilot.backend.catalog.domain.model.SystemRefreshToken;
import cargopilot.backend.common.signin.adapter.persistence.SessionTokenRepository;

interface SystemRefreshTokenRepository extends SessionTokenRepository<SystemRefreshToken>, SystemRefreshTokenStore {}
