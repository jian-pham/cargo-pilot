package dev.cargopilot.master.application.mapper;

import dev.cargopilot.common.mapping.TextCleaner;
import dev.cargopilot.common.time.TimeMapper;
import dev.cargopilot.master.api.PartnerRef;
import dev.cargopilot.master.application.dto.PartnerRequest;
import dev.cargopilot.master.application.dto.PartnerResponse;
import dev.cargopilot.master.domain.model.TradePartner;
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
