package dev.cargopilot.catalog.application.port.in;

import dev.cargopilot.catalog.domain.model.EncryptedPassword;

/** Encrypts a database password to store it, and decrypts it to open a pool. Not a hash: PostgreSQL needs the real one. */
public interface PasswordCipherService {
    EncryptedPassword encrypt(String password);

    String decrypt(EncryptedPassword password);
}
