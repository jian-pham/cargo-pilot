package dev.cargopilot.master.service.impl;

import dev.cargopilot.common.rules.RecordFields;
import dev.cargopilot.common.saving.SaveSteps;
import dev.cargopilot.master.dto.PartnerRequest;
import dev.cargopilot.master.entity.TradePartner;
import dev.cargopilot.master.mapper.TradePartnerMapper;
import dev.cargopilot.master.repository.TradePartnerRepository;
import org.springframework.stereotype.Component;

@Component
class TradePartnerSave implements SaveSteps<PartnerRequest, PartnerRequest, TradePartner> {
    private static final RecordFields<TradePartner> FIELDS = RecordFields.<TradePartner>of("MDM_CMP_PTN", PartnerRequest.class)
            .text("code", TradePartner::getCode)
            .text("name", TradePartner::getName)
            // Only asked: each company has choices of its own, so no rule for all of them can fill one in.
            .text("partnerGroup", TradePartner::getPartnerGroup)
            .text("taxId", TradePartner::getTaxId, TradePartner::setTaxId)
            .text("address", TradePartner::getAddress, TradePartner::setAddress)
            .text("email", TradePartner::getEmail, TradePartner::setEmail)
            .yesNo("active", TradePartner::isActive);

    private final TradePartnerRepository repository;
    private final TradePartnerMapper mapper;

    TradePartnerSave(TradePartnerRepository repository, TradePartnerMapper mapper) {
        this.repository = repository;
        this.mapper = mapper;
    }

    @Override
    public String name() {
        return "trade partner";
    }

    @Override
    public TradePartnerRepository repository() {
        return repository;
    }

    @Override
    public RecordFields<TradePartner> fields() {
        return FIELDS;
    }

    @Override
    public TradePartner create(PartnerRequest body) {
        return mapper.toEntity(body);
    }

    @Override
    public void change(TradePartner partner, PartnerRequest body) {
        mapper.update(partner, body);
    }
}
