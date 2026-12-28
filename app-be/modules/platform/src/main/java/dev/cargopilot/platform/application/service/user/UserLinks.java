package dev.cargopilot.platform.application.service.user;

import dev.cargopilot.common.signin.PasswordLinks;
import dev.cargopilot.common.signin.SignIn;
import dev.cargopilot.common.time.TimeMapper;
import dev.cargopilot.platform.application.dto.signin.PasswordLinkResponse;
import dev.cargopilot.platform.domain.model.AppUser;
import dev.cargopilot.platform.domain.model.RefreshToken;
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
