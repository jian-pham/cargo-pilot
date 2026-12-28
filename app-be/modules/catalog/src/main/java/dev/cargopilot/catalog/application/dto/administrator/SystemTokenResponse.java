package dev.cargopilot.catalog.application.dto.administrator;

public record SystemTokenResponse(String accessToken, long expiresIn, String refreshToken, String displayName) {}
