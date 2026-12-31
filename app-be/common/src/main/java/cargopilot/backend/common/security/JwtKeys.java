package cargopilot.backend.common.security;

import com.nimbusds.jose.JOSEException;
import com.nimbusds.jose.JWSAlgorithm;
import com.nimbusds.jose.jwk.JWK;
import com.nimbusds.jose.jwk.JWKSet;
import com.nimbusds.jose.jwk.KeyUse;
import com.nimbusds.jose.jwk.RSAKey;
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
import java.util.ArrayList;
import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * The key pairs of access tokens. Every public key in the directory is accepted and published, one pair signs, so a key
 * can be replaced while tokens of the old one live (ADR 0008). The private file is read only by the side that signs: a
 * service that merely checks tokens can run without it.
 *
 * @param keyDirectory holds {id}.public.der and {id}.private.der for each pair
 * @param currentId the pair that signs
 * @param generateKeys development only: create the current pair when it does not exist
 */
@ConfigurationProperties("cargopilot.jwt")
public record JwtKeys(Path keyDirectory, String currentId, boolean generateKeys) {
    public static final String ISSUER = "cargopilot";
    /** Tokens of a company's users. */
    public static final String AUDIENCE = "cargopilot-api";
    /** Tokens of system administrators. They name no company. */
    public static final String SYSTEM_AUDIENCE = "cargopilot-system";
    /** The type of an access token, RFC 9068. */
    public static final String TOKEN_TYPE = "at+jwt";

    private static final String PUBLIC = ".public.der";
    private static final String PRIVATE = ".private.der";

    public JwtKeys {
        if (generateKeys && Files.notExists(file(keyDirectory, currentId, PRIVATE)) && Files.notExists(file(keyDirectory, currentId, PUBLIC))) {
            generate(keyDirectory, currentId);
        }
    }

    /** What checks a token. Holds no private part, so it can be published as it is. */
    public JWKSet publicKeys() {
        try (var files = Files.list(keyDirectory)) {
            var keys = new ArrayList<JWK>();
            for (Path file : files.filter(f -> f.getFileName().toString().endsWith(PUBLIC)).sorted().toList()) {
                keys.add(publicKey(file).build());
            }
            if (keys.isEmpty()) {
                throw new IllegalStateException("no public token key in " + keyDirectory);
            }
            return new JWKSet(keys);
        } catch (IOException e) {
            throw new IllegalStateException("cannot read the token keys in " + keyDirectory, e);
        }
    }

    /** The current pair, with its private part. */
    public RSAKey signingKey() {
        Path file = file(keyDirectory, currentId, PRIVATE);
        try {
            var secret = (RSAPrivateKey) KeyFactory.getInstance("RSA").generatePrivate(new PKCS8EncodedKeySpec(Files.readAllBytes(file)));
            var pair = publicKey(file(keyDirectory, currentId, PUBLIC)).privateKey(secret).build();
            if (!pair.toRSAPublicKey().getModulus().equals(secret.getModulus())) {
                throw new IllegalStateException("the public and private files of the token key " + currentId + " are not a pair");
            }
            return pair;
        } catch (IOException | GeneralSecurityException | JOSEException e) {
            throw new IllegalStateException("cannot read the private token key " + file, e);
        }
    }

    /** The kid is made from the key itself: a new pair under an old file name would otherwise be taken for the old one. */
    private static RSAKey.Builder publicKey(Path file) {
        try {
            var key = (RSAPublicKey) KeyFactory.getInstance("RSA").generatePublic(new X509EncodedKeySpec(Files.readAllBytes(file)));
            return new RSAKey.Builder(key).keyUse(KeyUse.SIGNATURE).algorithm(JWSAlgorithm.RS256).keyIDFromThumbprint();
        } catch (IOException | GeneralSecurityException | JOSEException e) {
            throw new IllegalStateException("cannot read the public token key " + file, e);
        }
    }

    private static void generate(Path directory, String id) {
        try {
            var generator = KeyPairGenerator.getInstance("RSA");
            generator.initialize(2048);
            KeyPair pair = generator.generateKeyPair();
            Files.createDirectories(directory);
            Files.write(file(directory, id, PRIVATE), pair.getPrivate().getEncoded());
            Files.write(file(directory, id, PUBLIC), pair.getPublic().getEncoded());
        } catch (IOException | GeneralSecurityException e) {
            throw new IllegalStateException("cannot create a key pair in " + directory, e);
        }
    }

    private static Path file(Path directory, String id, String ending) {
        if (id == null || !id.matches("[A-Za-z0-9][A-Za-z0-9_-]{0,49}")) {
            throw new IllegalStateException("JWT_KEY_ID must name the key pair that signs tokens, with letters, digits, - and _ only");
        }
        return directory.resolve(id + ending);
    }
}
