package dev.cargopilot.catalog.application.service.tenant;

import dev.cargopilot.catalog.adapter.out.keys.DatabaseKeys;
import dev.cargopilot.catalog.application.port.in.PasswordCipherService;
import dev.cargopilot.catalog.domain.model.EncryptedPassword;
import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.Key;
import java.security.spec.MGF1ParameterSpec;
import java.util.Base64;
import javax.crypto.Cipher;
import javax.crypto.spec.OAEPParameterSpec;
import javax.crypto.spec.PSource;
import org.springframework.stereotype.Service;

@Service
class PasswordCipherServiceImpl implements PasswordCipherService {
    /** Said in full: with the algorithm name alone, Java takes SHA-1 for MGF1, and other tools would not agree. */
    private static final OAEPParameterSpec OAEP =
            new OAEPParameterSpec("SHA-256", "MGF1", MGF1ParameterSpec.SHA256, PSource.PSpecified.DEFAULT);

    private final DatabaseKeys keys;

    PasswordCipherServiceImpl(DatabaseKeys keys) {
        this.keys = keys;
    }

    @Override
    public EncryptedPassword encrypt(String password) {
        String keyId = keys.currentId();
        try {
            byte[] encrypted = run(Cipher.ENCRYPT_MODE, keys.publicKey(keyId), password.getBytes(StandardCharsets.UTF_8));
            return new EncryptedPassword(keyId, Base64.getEncoder().encodeToString(encrypted));
        } catch (GeneralSecurityException e) {
            throw new IllegalStateException("cannot encrypt a database password with key " + keyId, e);
        }
    }

    @Override
    public String decrypt(EncryptedPassword password) {
        try {
            byte[] encrypted = Base64.getDecoder().decode(password.ciphertext());
            return new String(run(Cipher.DECRYPT_MODE, keys.privateKey(password.keyId()), encrypted), StandardCharsets.UTF_8);
        } catch (GeneralSecurityException | IllegalArgumentException e) {
            throw new IllegalStateException("cannot decrypt a database password with key " + password.keyId(), e);
        }
    }

    private static byte[] run(int mode, Key key, byte[] input) throws GeneralSecurityException {
        var cipher = Cipher.getInstance("RSA/ECB/OAEPPadding");
        cipher.init(mode, key, OAEP);
        return cipher.doFinal(input);
    }
}
