package cargopilot.backend.common.history;

import cargopilot.backend.common.history.port.ScreenCodes;
import cargopilot.backend.common.security.TokenClaims;
import jakarta.servlet.http.HttpServletRequest;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.stereotype.Component;

/** Says who makes the current call, and from which screen. */
@Component
public class Callers {
    /** Set by our frontend from the open tab. Anybody can write anything in it, so it informs and proves nothing. */
    private static final String SCREEN = "X-Screen";
    /** As long as the column. */
    private static final int LONGEST_CODE = 30;
    private static final Logger log = LoggerFactory.getLogger(Callers.class);

    private final ObjectProvider<ScreenCodes> screens;
    /** Tenant and code of the screens that were found. They only ever come with a release, so nothing here grows old. */
    private final Set<String> known = ConcurrentHashMap.newKeySet();

    /** Looked up late: the screens are read through JPA, and the security filters are made before it. */
    Callers(ObjectProvider<ScreenCodes> screens) {
        this.screens = screens;
    }

    /** Once the token is checked, inside the work for its company. A system administrator has no company, and no screen of one. */
    public void identify(Jwt token, HttpServletRequest request) {
        String tenant = token.getClaimAsString(TokenClaims.TENANT);
        CurrentCall.isMadeBy(tenant, token.getSubject(), token.getClaimAsString(TokenClaims.NAME), token.getClaimAsString(TokenClaims.OFFICE));
        var call = CurrentCall.get();
        String screen = request.getHeader(SCREEN);
        if (call != null && call.isRecorded() && screen != null && !screen.isEmpty() && screen.length() <= LONGEST_CODE && isKnown(tenant, screen)) {
            call.cameFrom(screen);
        }
    }

    private boolean isKnown(String tenant, String screen) {
        String key = tenant + "/" + screen;
        if (known.contains(key)) {
            return true;
        }
        try {
            if (!screens.getObject().exists(screen)) {
                return false;
            }
        } catch (RuntimeException e) {
            // The work that follows meets the same trouble and explains it to the caller.
            log.warn("The screen of a call could not be checked: {}", e.getMessage());
            return false;
        }
        known.add(key);
        return true;
    }
}
