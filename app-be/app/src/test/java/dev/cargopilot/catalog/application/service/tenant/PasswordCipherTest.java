package dev.cargopilot.catalog.application.service.tenant;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import dev.cargopilot.catalog.adapter.out.keys.DatabaseKeys;
import dev.cargopilot.catalog.adapter.out.keys.KeyProperties;
import dev.cargopilot.catalog.domain.model.EncryptedPassword;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.attribute.AclFileAttributeView;
import java.nio.file.attribute.PosixFileAttributeView;
import java.nio.file.attribute.PosixFilePermission;
import java.security.KeyPairGenerator;
import java.util.Base64;
import javax.crypto.Cipher;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

class PasswordCipherTest {
    private static final String PASSWORD = "pässword 'with\" everything;";

    @TempDir
    Path directory;

    private DatabaseKeys keys(String currentId, boolean generate) {
        return new DatabaseKeys(new KeyProperties(directory, currentId, generate));
    }

    @Test
    void turnsAPasswordBackAndNeverEncryptsItTheSameWayTwice() {
        var cipher = new PasswordCipherServiceImpl(keys("one", true));
        var first = cipher.encrypt(PASSWORD);
        assertThat(cipher.decrypt(first)).isEqualTo(PASSWORD);
        assertThat(cipher.encrypt(PASSWORD).ciphertext()).isNotEqualTo(first.ciphertext());
    }

    @Test
    void aReplacedKeyStillOpensTheRowsThatNameIt() {
        var old = new PasswordCipherServiceImpl(keys("one", true)).encrypt(PASSWORD);
        var cipher = new PasswordCipherServiceImpl(keys("two", true));
        var fresh = cipher.encrypt(PASSWORD);
        assertThat(old.keyId()).isEqualTo("one");
        assertThat(fresh.keyId()).isEqualTo("two");
        assertThat(cipher.decrypt(old)).isEqualTo(cipher.decrypt(fresh)).isEqualTo(PASSWORD);
    }

    @Test
    void theWrongKeyOpensNothingAndTheFailureHoldsNoPassword() {
        var encrypted = new PasswordCipherServiceImpl(keys("one", true)).encrypt(PASSWORD);
        var cipher = new PasswordCipherServiceImpl(keys("two", true));
        for (String id : new String[] {"two", "gone", "../one"}) {
            assertThatThrownBy(() -> cipher.decrypt(new EncryptedPassword(id, encrypted.ciphertext())))
                    .as(id).isInstanceOf(IllegalStateException.class).hasMessageNotContaining(PASSWORD);
        }
    }

    /** With the algorithm name alone, Java uses SHA-1 for MGF1. That must not open what we wrote. */
    @Test
    void bothDigestsAreSha256() throws Exception {
        var keys = keys("one", true);
        var encrypted = new PasswordCipherServiceImpl(keys).encrypt(PASSWORD);
        var javaDefault = Cipher.getInstance("RSA/ECB/OAEPWithSHA-256AndMGF1Padding");
        javaDefault.init(Cipher.DECRYPT_MODE, keys.privateKey("one"));
        assertThatThrownBy(() -> javaDefault.doFinal(Base64.getDecoder().decode(encrypted.ciphertext()))).isInstanceOf(java.security.GeneralSecurityException.class);
        assertThat(keys.publicKey("one").getModulus().bitLength()).isGreaterThanOrEqualTo(3072);
    }

    @Test
    void aMissingWeakOrBrokenKeyStopsTheStart() throws Exception {
        assertThatThrownBy(() -> keys("one", false)).isInstanceOf(IllegalStateException.class);
        assertThatThrownBy(() -> keys("", true)).hasMessageContaining("CATALOG_KEY_ID");

        keys("one", true);
        keys("two", true);
        Files.copy(directory.resolve("one.public.der"), directory.resolve("mixed.public.der"));
        Files.copy(directory.resolve("two.private.der"), directory.resolve("mixed.private.der"));
        assertThatThrownBy(() -> keys("mixed", true)).hasMessageContaining("not a pair");

        Files.delete(directory.resolve("one.public.der"));
        assertThatThrownBy(() -> keys("one", true)).isInstanceOf(IllegalStateException.class);

        var generator = KeyPairGenerator.getInstance("RSA");
        generator.initialize(2048);
        var weak = generator.generateKeyPair();
        Files.write(directory.resolve("weak.public.der"), weak.getPublic().getEncoded());
        Files.write(directory.resolve("weak.private.der"), weak.getPrivate().getEncoded());
        assertThatThrownBy(() -> keys("weak", true)).hasMessageContaining("3072");
    }

    @Test
    void onlyTheOwnerMayReadThePrivateFile() throws Exception {
        keys("one", true);
        var file = directory.resolve("one.private.der");
        var posix = Files.getFileAttributeView(file, PosixFileAttributeView.class);
        if (posix != null) {
            assertThat(posix.readAttributes().permissions()).containsExactlyInAnyOrder(PosixFilePermission.OWNER_READ, PosixFilePermission.OWNER_WRITE);
        } else {
            var acl = Files.getFileAttributeView(file, AclFileAttributeView.class);
            assertThat(acl.getAcl()).isNotEmpty().allSatisfy(entry -> assertThat(entry.principal()).isEqualTo(acl.getOwner()));
        }
    }
}
