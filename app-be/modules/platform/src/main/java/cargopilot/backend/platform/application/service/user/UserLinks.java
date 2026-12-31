package cargopilot.backend.platform.application.service.user;

import cargopilot.backend.common.signin.PasswordLinks;
import cargopilot.backend.common.signin.SignIn;
import cargopilot.backend.common.time.TimeMapper;
import cargopilot.backend.platform.application.dto.signin.PasswordLinkResponse;
import cargopilot.backend.platform.domain.model.AppUser;
import cargopilot.backend.platform.domain.model.RefreshToken;
import java.time.Instant;
import org.springframework.stereotype.Component;

/** The links by which users choose a password. */
@Component
class UserLinks {
    private final SignIn<AppUser, RefreshToken> signIn;
    private final PasswordLinks links;

    UserLinks(SignIn<AppUser, RefreshToken> signIn, PasswordLinks links) {
        this.signIn = signIn;
        this.links = links;
    }

    PasswordLinkResponse make(AppUser user, String tenant) {
        Instant until = Instant.now().plus(links.ttl());
        return new PasswordLinkResponse(links.ofTenant(tenant, signIn.makeLink(user, until)), TimeMapper.toUserTime(until));
    }
}
