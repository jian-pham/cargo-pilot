package dev.cargopilot.platform.application.dto.signin;

public record TokenResponse(String accessToken, long expiresIn, String refreshToken, String displayName) {}
