package dev.cargopilot.master.service.impl;

import dev.cargopilot.common.choices.ChoiceUse;
import dev.cargopilot.master.repository.TradePartnerRepository;
import java.util.Collection;
import java.util.Set;
import org.springframework.stereotype.Component;

/** Which partner groups cannot be deleted, because a partner has them. */
@Component
class PartnerGroupUse implements ChoiceUse {
    private final TradePartnerRepository partners;

    PartnerGroupUse(TradePartnerRepository partners) {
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
