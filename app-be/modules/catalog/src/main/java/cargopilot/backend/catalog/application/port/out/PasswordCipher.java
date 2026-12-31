package cargopilot.backend.catalog.application.port.out;

import cargopilot.backend.catalog.domain.model.EncryptedPassword;

/** Encrypts a database password to store it, and decrypts it to open a pool. Not a hash: PostgreSQL needs the real one. */
public interface PasswordCipher {
    EncryptedPassword encrypt(String password);

    /** @throws IllegalStateException when the key that encrypted it is gone or is another one */
    String decrypt(EncryptedPassword password);
}
