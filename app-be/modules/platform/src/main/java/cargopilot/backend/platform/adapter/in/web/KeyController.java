package cargopilot.backend.platform.adapter.in.web;

import cargopilot.backend.common.security.JwtKeys;
import java.util.Map;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

/** Where the gateway, or any library for tokens, gets the public keys. The one answer without an Envelope: RFC 7517 sets its shape. */
@RestController
class KeyController {
    private final Map<String, Object> keys;

    KeyController(JwtKeys keys) {
        this.keys = keys.publicKeys().toJSONObject();
    }

    @GetMapping("/.well-known/jwks.json")
    Map<String, Object> keys() {
        return keys;
    }
}
