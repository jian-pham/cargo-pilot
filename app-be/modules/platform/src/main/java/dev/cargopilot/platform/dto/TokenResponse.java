package dev.cargopilot.platform.dto;

public record TokenResponse(String accessToken, long expiresIn, String refreshToken, String displayName) {}
