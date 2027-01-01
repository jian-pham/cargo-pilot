package cargopilot.backend.trial.application.mapper;

import cargopilot.backend.common.mapping.TextCleaner;
import cargopilot.backend.trial.application.dto.DemoOrderRequest;
import cargopilot.backend.trial.application.dto.DemoOrderResponse;
import cargopilot.backend.trial.domain.model.Amounts;
import cargopilot.backend.trial.domain.model.DemoOrder;
import cargopilot.backend.trial.domain.model.DemoOrderLine;
import java.math.BigDecimal;
import java.util.List;
import org.mapstruct.BeanMapping;
import org.mapstruct.Context;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.MappingTarget;
import org.mapstruct.Named;
import org.mapstruct.ReportingPolicy;

@Mapper(uses = TextCleaner.class)
public interface DemoOrderMapper {
    /** Replaces every field a caller may set, but for the lines. What is worked out is set by the save. */
    @Mapping(target = "lines", ignore = true)
    @BeanMapping(unmappedTargetPolicy = ReportingPolicy.IGNORE)
    void update(@MappingTarget DemoOrder order, DemoOrderRequest request);

    @BeanMapping(unmappedTargetPolicy = ReportingPolicy.IGNORE)
    void updateLine(@MappingTarget DemoOrderLine line, DemoOrderRequest.Line request);

    @Mapping(target = "rate", source = "order.rate", qualifiedByName = "plain")
    @Mapping(target = "lines", expression = "java(lines(order, currency))")
    @Mapping(target = "localTotal", expression = "java(money(order.getLocalTotal(), localCurrency))")
    DemoOrderResponse toResponse(DemoOrder order, String localCurrency, long tasks, @Context String currency);

    @Mapping(target = "note", ignore = true)
    DemoOrderResponse withoutNote(DemoOrderResponse answer);

    default List<DemoOrderResponse.Line> lines(DemoOrder order, String currency) {
        return order.getLines().stream().map(line -> new DemoOrderResponse.Line(line.getId(), line.getDescription(), money(line.getAmount(), currency), plain(line.getVatPercent()))).toList();
    }

    /** With the decimals of the currency: the database has four of each. */
    default String money(BigDecimal amount, @Context String currency) {
        return Amounts.round(amount, currency).toPlainString();
    }

    @Named("plain")
    default String plain(BigDecimal number) {
        return number.stripTrailingZeros().toPlainString();
    }
}
