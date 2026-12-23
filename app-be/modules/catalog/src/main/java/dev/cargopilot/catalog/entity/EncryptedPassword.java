package dev.cargopilot.catalog.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;

/** @param keyId the key pair that can turn {@code ciphertext} back */
@Embeddable
public record EncryptedPassword(String keyId, @Column(name = "encrypted_password") String ciphertext) {}
