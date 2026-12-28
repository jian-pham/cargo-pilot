package dev.cargopilot.platform.application.service.signin;

import dev.cargopilot.common.security.JwtKeys;
import dev.cargopilot.common.security.TokenClaims;
import dev.cargopilot.common.tenancy.TenantContext;
import dev.cargopilot.platform.api.AccessToken;
import dev.cargopilot.platform.api.SystemTokens;
import dev.cargopilot.platform.application.port.in.TokenService;
import dev.cargopilot.platform.application.port.out.OfficeStore;
import dev.cargopilot.platform.application.port.out.TokenSigner;
import dev.cargopilot.platform.domain.model.AppUser;
import java.util.Map;
import java.util.UUID;
import org.springframework.stereotype.Service;

@Service
class TokenServiceImpl implements TokenService, SystemTokens {
    private final OfficeStore offices;
    private final TokenSigner signer;

    TokenServiceImpl(OfficeStore offices, TokenSigner signer) {
        this.offices = offices;
        this.signer = signer;
    }

    @Override
    public AccessToken issue(AppUser user, UUID session) {
        var office = offices.findByCode(user.getOfficeCode()).orElseThrow();
        return signer.sign(JwtKeys.AUDIENCE, user.getLoginId(), user.getDisplayName(), session, Map.of(
                TokenClaims.TENANT, TenantContext.current(),
                TokenClaims.OFFICE, office.getCode(),
                TokenClaims.TIME_ZONE, office.getTimeZone().getId()));
    }

    @Override
    public AccessToken issue(String loginId, String displayName, UUID session) {
        return signer.sign(JwtKeys.SYSTEM_AUDIENCE, loginId, displayName, session, Map.of());
    }
}
