package dev.cargopilot.common.security;

import java.util.List;
import org.springframework.http.HttpMethod;

/** One API and who may call it, as written in access-rules/{module}.yml. */
record AccessRule(HttpMethod method, String path, List<String> access) {
    private static final String PUBLIC = "public";
    private static final String SIGNED_IN = "signed-in";

    AccessRule {
        if (method == null || path == null || access == null || access.isEmpty()) {
            throw new IllegalStateException("an access rule needs a method, a path and an access: " + method + " " + path);
        }
        if (path.contains("*")) {
            throw new IllegalStateException("an access rule names one API, never a pattern: " + method + " " + path);
        }
        // Anything else is a mistake that would silently refuse everybody.
        boolean word = access.size() == 1 && (access.contains(PUBLIC) || access.contains(SIGNED_IN));
        if (!word && !access.stream().allMatch(code -> code.matches("[a-z][a-z-]*:[a-z][a-z-]*"))) {
            throw new IllegalStateException("access must be public, signed-in or permissions such as partner:read: " + method + " " + path + " " + access);
        }
    }

    boolean isPublic() {
        return access.contains(PUBLIC);
    }

    boolean isSignedIn() {
        return access.contains(SIGNED_IN);
    }

    /** The names of path variables do not matter: /a/{id} and /a/{code} are the same API. */
    String key() {
        return key(method.name(), path);
    }

    static String key(String method, String path) {
        return method + " " + path.replaceAll("\\{[^}]*}", "{}");
    }
}
