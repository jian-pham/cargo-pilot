package cargopilot.backend.trial.application.mapper;

import cargopilot.backend.common.mapping.TextCleaner;
import cargopilot.backend.trial.application.dto.DemoBlRequest;
import cargopilot.backend.trial.application.dto.DemoBlResponse;
import cargopilot.backend.trial.domain.model.Amounts;
import cargopilot.backend.trial.domain.model.DemoBl;
import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
import org.mapstruct.BeanMapping;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.MappingTarget;
import org.mapstruct.ReportingPolicy;

@Mapper(uses = TextCleaner.class)
public interface DemoBlMapper {
    /** Replaces every field a caller may set. What is worked out is set by the save. */
    @BeanMapping(unmappedTargetPolicy = ReportingPolicy.IGNORE)
    void update(@MappingTarget DemoBl bl, DemoBlRequest request);

    /** @param choices that count for it, which may be more than it keeps */
    @Mapping(target = "currency", source = "currency")
    @Mapping(target = "choices", source = "choices")
    @Mapping(target = "charges", expression = "java(charges(bl, currency))")
    @Mapping(target = "costs", expression = "java(costs(bl, currency))")
    @Mapping(target = "receivable", expression = "java(money(bl.getReceivable(), currency))")
    @Mapping(target = "tax", expression = "java(money(bl.getTax(), currency))")
    @Mapping(target = "payable", expression = "java(money(bl.getPayable(), currency))")
    @Mapping(target = "profit", expression = "java(money(bl.getProfit(), currency))")
    DemoBlResponse toResponse(DemoBl bl, String currency, Map<String, String> choices);

    default List<DemoBlResponse.Charge> charges(DemoBl bl, String currency) {
        return bl.getCharges().stream().map(charge -> new DemoBlResponse.Charge(charge.description(), money(charge.amount(), currency), plain(charge.vatPercent()))).toList();
    }

    default List<DemoBlResponse.Cost> costs(DemoBl bl, String currency) {
        return bl.getCosts().stream().map(cost -> new DemoBlResponse.Cost(cost.description(), money(cost.amount(), currency))).toList();
    }

    /** With the decimals of the currency: the database has four of each. */
    default String money(BigDecimal amount, String currency) {
        return Amounts.round(amount, currency).toPlainString();
    }

    /** Weights, volumes and percentages. */
    default String plain(BigDecimal number) {
        return number == null ? null : number.stripTrailingZeros().toPlainString();
    }
}
