package dev.cargopilot.common.security;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.security.GeneralSecurityException;
import java.security.KeyFactory;
import java.security.KeyPair;
import java.security.KeyPairGenerator;
import java.security.interfaces.RSAPrivateKey;
import java.security.interfaces.RSAPublicKey;
import java.security.spec.PKCS8EncodedKeySpec;
import java.security.spec.X509EncodedKeySpec;
import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * Where the signing key pair is. The private file is read only when a token is issued, so a service that
 * merely checks tokens can run without it.
 *
 * @param generateKeys development only: create a pair when the directory has none
 */
@ConfigurationProperties("cargopilot.jwt")
public record JwtKeys(Path keyDirectory, boolean generateKeys) {
    public static final String ISSUER = "cargopilot";

    public JwtKeys {
        if (generateKeys && Files.notExists(privateFile(keyDirectory)) && Files.notExists(publicFile(keyDirectory))) {
            generate(keyDirectory);
        }
    }

    public RSAPublicKey publicKey() {
        try {
            return (RSAPublicKey) KeyFactory.getInstance("RSA").generatePublic(new X509EncodedKeySpec(Files.readAllBytes(publicFile(keyDirectory))));
        } catch (IOException | GeneralSecurityException e) {
            throw new IllegalStateException("cannot read the public key in " + keyDirectory, e);
        }
    }

    public RSAPrivateKey privateKey() {
        try {
            return (RSAPrivateKey) KeyFactory.getInstance("RSA").generatePrivate(new PKCS8EncodedKeySpec(Files.readAllBytes(privateFile(keyDirectory))));
        } catch (IOException | GeneralSecurityException e) {
            throw new IllegalStateException("cannot read the private key in " + keyDirectory, e);
        }
    }

    private static void generate(Path directory) {
        try {
            var generator = KeyPairGenerator.getInstance("RSA");
            generator.initialize(2048);
            KeyPair pair = generator.generateKeyPair();
            Files.createDirectories(directory);
            Files.write(privateFile(directory), pair.getPrivate().getEncoded());
            Files.write(publicFile(directory), pair.getPublic().getEncoded());
        } catch (IOException | GeneralSecurityException e) {
            throw new IllegalStateException("cannot create a key pair in " + directory, e);
        }
    }

    private static Path privateFile(Path directory) {
        return directory.resolve("private.der");
    }

    private static Path publicFile(Path directory) {
        return directory.resolve("public.der");
    }
}
