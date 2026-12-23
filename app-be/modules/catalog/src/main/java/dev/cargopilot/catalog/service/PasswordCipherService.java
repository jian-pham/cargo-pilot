package dev.cargopilot.catalog.service;

import dev.cargopilot.catalog.entity.EncryptedPassword;

/** Encrypts a database password to store it, and decrypts it to open a pool. Not a hash: PostgreSQL needs the real one. */
public interface PasswordCipherService {
    EncryptedPassword encrypt(String password);

    String decrypt(EncryptedPassword password);
}
