package cargopilot.backend.common.repeat;

import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.util.Arrays;
import java.util.Locale;
import java.util.regex.Pattern;
import javax.crypto.Cipher;
import javax.crypto.Mac;
import javax.crypto.spec.GCMParameterSpec;
import javax.crypto.spec.SecretKeySpec;

/**
 * The key of one user for one call. It is never stored: an answer can hold a link to choose a password, and a request the password of a
 * database. What is stored is made with the key, so only the caller who has it can find the answer and open it.
 */
public final class CallKey {
    private static final Pattern UUID = Pattern.compile("[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}");
    private static final String HMAC = "HmacSHA256";
    private static final String CIPHER = "AES/GCM/NoPadding";
    private static final int NONCE_BYTES = 12;
    private static final int TAG_BITS = 128;
    private static final SecureRandom RANDOM = new SecureRandom();

    private final byte[] secret;
    private final String loginId;
    private final String call;

    private CallKey(String key, String loginId, String call) {
        this.secret = key.getBytes(StandardCharsets.US_ASCII);
        this.loginId = loginId;
        this.call = call;
    }

    /** @return null when it is missing or no UUID. A short one could be guessed. */
    public static CallKey of(String sent, String loginId, String call) {
        String key = sent == null ? "" : sent.toLowerCase(Locale.ROOT);
        return UUID.matcher(key).matches() ? new CallKey(key, loginId, call) : null;
    }

    public String loginId() {
        return loginId;
    }

    public String call() {
        return call;
    }

    /** Finds the row. Another user or another call with the same key has another one. */
    public byte[] id() {
        return mac("id", new byte[0]);
    }

    public byte[] fingerprint(byte[] request) {
        return mac("request", request);
    }

    public boolean isSame(byte[] fingerprint, byte[] request) {
        return MessageDigest.isEqual(fingerprint, fingerprint(request));
    }

    public byte[] seal(byte[] answer) {
        byte[] nonce = new byte[NONCE_BYTES];
        RANDOM.nextBytes(nonce);
        byte[] sealed = crypt(Cipher.ENCRYPT_MODE, nonce, answer);
        return ByteBuffer.allocate(nonce.length + sealed.length).put(nonce).put(sealed).array();
    }

    public byte[] open(byte[] sealed) {
        return crypt(Cipher.DECRYPT_MODE, Arrays.copyOf(sealed, NONCE_BYTES), Arrays.copyOfRange(sealed, NONCE_BYTES, sealed.length));
    }

    private byte[] crypt(int mode, byte[] nonce, byte[] text) {
        try {
            var cipher = Cipher.getInstance(CIPHER);
            cipher.init(mode, new SecretKeySpec(mac("answer", new byte[0]), "AES"), new GCMParameterSpec(TAG_BITS, nonce));
            return cipher.doFinal(text);
        } catch (GeneralSecurityException e) {
            throw new IllegalStateException(e);
        }
    }

    private byte[] mac(String purpose, byte[] more) {
        try {
            var mac = Mac.getInstance(HMAC);
            mac.init(new SecretKeySpec(secret, HMAC));
            mac.update((purpose + "\n" + loginId + "\n" + call + "\n").getBytes(StandardCharsets.UTF_8));
            return mac.doFinal(more);
        } catch (GeneralSecurityException e) {
            throw new IllegalStateException(e);
        }
    }
}
