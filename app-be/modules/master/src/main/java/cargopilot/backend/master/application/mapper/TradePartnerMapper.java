package cargopilot.backend.master.application.mapper;

import cargopilot.backend.common.mapping.TextCleaner;
import cargopilot.backend.common.time.TimeMapper;
import cargopilot.backend.master.api.PartnerRef;
import cargopilot.backend.master.application.dto.PartnerRequest;
import cargopilot.backend.master.application.dto.PartnerResponse;
import cargopilot.backend.master.domain.model.TradePartner;
import org.mapstruct.Mapper;
import org.mapstruct.MappingTarget;

@Mapper(uses = {TextCleaner.class, TimeMapper.class})
public interface TradePartnerMapper {
    PartnerResponse toResponse(TradePartner partner);

    PartnerRef toRef(TradePartner partner);

    TradePartner toEntity(PartnerRequest request);

    /** Replaces every field a caller may set. */
    void update(@MappingTarget TradePartner partner, PartnerRequest request);
}
