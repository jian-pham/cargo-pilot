package cargopilot.backend.master.application.service;

import cargopilot.backend.common.choices.ChoiceUse;
import cargopilot.backend.master.application.port.out.TradePartnerStore;
import java.util.Collection;
import java.util.Set;
import org.springframework.stereotype.Component;

/** Which partner groups cannot be deleted, because a partner has them. */
@Component
class PartnerGroupUse implements ChoiceUse {
    private final TradePartnerStore partners;

    PartnerGroupUse(TradePartnerStore partners) {
        this.partners = partners;
    }

    @Override
    public String list() {
        return "partner-group";
    }

    @Override
    public Set<String> used(Collection<String> codes) {
        return partners.findUsedGroups(codes);
    }
}
