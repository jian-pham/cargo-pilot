package dev.cargopilot.catalog.dto;

public record SystemTokenResponse(String accessToken, long expiresIn, String refreshToken, String displayName) {}
