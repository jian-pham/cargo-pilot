package cargopilot.backend.platform.api;

import java.util.Set;

/**
 * One button of a program as it counts now.
 *
 * @param code what roles are given, such as user:password-link
 * @param rights what its function needs besides
 * @param group null for none
 * @param ofPage the page brings it, and the product has its code among the controls
 * @param missing its function is not in the running version, so it is not drawn
 */
public record ScreenButton(String program, String code, Set<String> rights, ButtonValues values, ButtonGroup group, boolean ofPage, boolean missing) {
    /** Something else on the screen needs the same right, so without this button the call is still open to whoever has the other. */
    boolean sharesWith(ScreenButton other) {
        return !code.equals(other.code) && other.rights.stream().anyMatch(rights::contains);
    }
}
