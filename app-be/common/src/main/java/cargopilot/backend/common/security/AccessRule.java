package cargopilot.backend.common.security;

import cargopilot.backend.common.history.ActivityAction;
import java.util.List;
import org.springframework.http.HttpMethod;

/**
 * One API and who may call it, as written in access-rules/{module}.yml.
 *
 * @param program the one the call belongs to, which the company's package must have, or "none". Said for every call of a
 *     company's user, so that nobody sells a call for nothing by forgetting it. The other calls have no package
 * @param action what the user does with it, for the history. Null: SAVE when the call writes, and nothing when it reads
 */
public record AccessRule(HttpMethod method, String path, List<String> access, String program, ActivityAction action) {
    private static final String PUBLIC = "public";
    private static final String SIGNED_IN = "signed-in";
    private static final String SYSTEM = "system";
    private static final String NO_PROGRAM = "none";
    /** The gateway tells the two kinds of token apart by this path, so the rules must agree with it. */
    private static final String SYSTEM_PATH = "/api/system/";

    public AccessRule {
        if (method == null || path == null || access == null || access.isEmpty()) {
            throw new IllegalStateException("an access rule needs a method, a path and an access: " + method + " " + path);
        }
        if (path.contains("*")) {
            throw new IllegalStateException("an access rule names one API, never a pattern: " + method + " " + path);
        }
        // Anything else is a mistake that would silently refuse everybody.
        boolean word = access.size() == 1 && (access.contains(PUBLIC) || access.contains(SIGNED_IN) || access.contains(SYSTEM));
        if (!word && !access.stream().allMatch(code -> code.matches("[a-z][a-z-]*:[a-z][a-z-]*"))) {
            throw new IllegalStateException("access must be public, signed-in, system or permissions such as partner:read: " + method + " " + path + " " + access);
        }
        if (!access.contains(PUBLIC) && access.contains(SYSTEM) != path.startsWith(SYSTEM_PATH)) {
            throw new IllegalStateException("access: system belongs to the paths under " + SYSTEM_PATH + " and to no other: " + method + " " + path);
        }
        boolean ofCompany = !access.contains(PUBLIC) && !access.contains(SYSTEM);
        if (ofCompany != (program != null) || (program != null && !program.equals(NO_PROGRAM) && !program.matches("[A-Z][A-Z0-9_]*"))) {
            throw new IllegalStateException("program must be a code such as MDM_CMP_PTN, or none, for the calls of a company's users and is not for others: "
                    + method + " " + path + " " + program);
        }
    }

    boolean belongsToProgram() {
        return program != null && !program.equals(NO_PROGRAM);
    }

    public boolean isPublic() {
        return access.contains(PUBLIC);
    }

    /** For system administrators, whose tokens open nothing else. Every other rule but public is for the users of a tenant. */
    public boolean isSystem() {
        return access.contains(SYSTEM);
    }

    public boolean isSignedIn() {
        return access.contains(SIGNED_IN);
    }

    /** The names of path variables do not matter: /a/{id} and /a/{code} are the same API. */
    public String key() {
        return key(method.name(), path);
    }

    public static String key(String method, String path) {
        return method + " " + path.replaceAll("\\{[^}]*}", "{}");
    }
}
