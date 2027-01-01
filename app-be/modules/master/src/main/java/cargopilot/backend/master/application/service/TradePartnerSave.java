package cargopilot.backend.master.application.service;

import cargopilot.backend.common.rules.RecordFields;
import cargopilot.backend.common.saving.step.SaveSteps;
import cargopilot.backend.master.application.dto.PartnerRequest;
import cargopilot.backend.master.application.mapper.TradePartnerMapper;
import cargopilot.backend.master.application.port.out.TradePartnerStore;
import cargopilot.backend.master.domain.model.TradePartner;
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

    private final TradePartnerStore repository;
    private final TradePartnerMapper mapper;

    TradePartnerSave(TradePartnerStore repository, TradePartnerMapper mapper) {
        this.repository = repository;
        this.mapper = mapper;
    }

    @Override
    public String name() {
        return "trade partner";
    }

    @Override
    public TradePartnerStore repository() {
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
