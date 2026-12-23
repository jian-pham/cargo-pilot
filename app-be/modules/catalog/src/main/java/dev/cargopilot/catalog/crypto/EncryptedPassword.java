package dev.cargopilot.catalog.crypto;

/** @param keyId the key pair that can turn {@code ciphertext} back */
public record EncryptedPassword(String keyId, String ciphertext) {}
