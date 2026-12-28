package dev.cargopilot.catalog.adapter.out.keys;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.security.GeneralSecurityException;
import java.security.KeyFactory;
import java.security.KeyPairGenerator;
import java.security.interfaces.RSAPrivateKey;
import java.security.interfaces.RSAPublicKey;
import java.security.spec.PKCS8EncodedKeySpec;
import java.security.spec.X509EncodedKeySpec;
import org.springframework.stereotype.Component;

/** The key pairs of the companies' database passwords, and of nothing else: the token keys are another pair. */
@Component
public class DatabaseKeys {
    private static final int BITS = 3072;

    private final Path directory;
    private final String currentId;

    public DatabaseKeys(KeyProperties properties) {
        this.directory = properties.directory();
        this.currentId = properties.currentId();
        if (currentId == null || currentId.isBlank()) {
            throw new IllegalStateException("CATALOG_KEY_ID must name the key pair for database passwords");
        }
        // One file without the other is an accident to look at, never a reason to make a new pair.
        if (properties.generate() && Files.notExists(privateFile(currentId)) && Files.notExists(publicFile(currentId))) {
            generate();
        }
        requireUsable();
    }

    public String currentId() {
        return currentId;
    }

    public RSAPublicKey publicKey(String id) {
        try {
            return (RSAPublicKey) KeyFactory.getInstance("RSA").generatePublic(new X509EncodedKeySpec(Files.readAllBytes(publicFile(id))));
        } catch (IOException | GeneralSecurityException e) {
            throw new IllegalStateException("cannot read the public database key " + id + " in " + directory, e);
        }
    }

    public RSAPrivateKey privateKey(String id) {
        try {
            return (RSAPrivateKey) KeyFactory.getInstance("RSA").generatePrivate(new PKCS8EncodedKeySpec(Files.readAllBytes(privateFile(id))));
        } catch (IOException | GeneralSecurityException e) {
            throw new IllegalStateException("cannot read the private database key " + id + " in " + directory, e);
        }
    }

    private void requireUsable() {
        var modulus = publicKey(currentId).getModulus();
        if (modulus.bitLength() < BITS) {
            throw new IllegalStateException("the database key " + currentId + " needs at least " + BITS + " bits");
        }
        if (!modulus.equals(privateKey(currentId).getModulus())) {
            throw new IllegalStateException("the public and private files of the database key " + currentId + " are not a pair");
        }
    }

    private void generate() {
        try {
            var generator = KeyPairGenerator.getInstance("RSA");
            generator.initialize(BITS);
            var pair = generator.generateKeyPair();
            Files.createDirectories(directory);
            OwnerOnlyFile.write(privateFile(currentId), pair.getPrivate().getEncoded());
            Files.write(publicFile(currentId), pair.getPublic().getEncoded());
        } catch (IOException | GeneralSecurityException e) {
            throw new IllegalStateException("cannot create a database key pair in " + directory, e);
        }
    }

    private Path privateFile(String id) {
        return file(id, ".private.der");
    }

    private Path publicFile(String id) {
        return file(id, ".public.der");
    }

    /** The id is also read from the database, so it must not be able to name a file elsewhere. */
    private Path file(String id, String ending) {
        if (!id.matches("[A-Za-z0-9][A-Za-z0-9_-]{0,49}")) {
            throw new IllegalStateException("a database key id has letters, digits, - and _ only");
        }
        return directory.resolve(id + ending);
    }
}
