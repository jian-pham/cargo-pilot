package cargopilot.backend.trial.application.mapper;

import cargopilot.backend.common.mapping.TextCleaner;
import cargopilot.backend.trial.application.dto.DemoBlChargeChoice;
import cargopilot.backend.trial.application.dto.DemoBlRequest;
import cargopilot.backend.trial.application.dto.DemoBlResponse;
import cargopilot.backend.trial.domain.model.Amounts;
import cargopilot.backend.trial.domain.model.DemoBl;
import cargopilot.backend.trial.domain.model.DemoBlChargeCode;
import cargopilot.backend.trial.domain.model.DemoBlFreight;
import cargopilot.backend.trial.domain.model.DemoBlTable;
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

    /** Without amounts, which the save works out. */
    @Mapping(target = "amount", ignore = true)
    @Mapping(target = "localAmount", ignore = true)
    DemoBlFreight toFreight(DemoBlRequest.Freight line);

    /** @param choices that count for it, which may be more than it keeps */
    @Mapping(target = "currency", source = "currency")
    @Mapping(target = "choices", source = "choices")
    @Mapping(target = "charges", expression = "java(freight(bl.getCharges(), currency))")
    @Mapping(target = "agentCharges", expression = "java(freight(bl.getAgentCharges(), currency))")
    @Mapping(target = "costs", expression = "java(freight(bl.getCosts(), currency))")
    @Mapping(target = "receivable", expression = "java(money(bl.getReceivable(), currency))")
    @Mapping(target = "tax", expression = "java(money(bl.getTax(), currency))")
    @Mapping(target = "agentBalance", expression = "java(money(bl.getAgentBalance(), currency))")
    @Mapping(target = "payable", expression = "java(money(bl.getPayable(), currency))")
    @Mapping(target = "profit", expression = "java(money(bl.getProfit(), currency))")
    DemoBlResponse toResponse(DemoBl bl, String currency, Map<String, String> choices);

    /** A line from before there were currencies is in that of the company. */
    default List<DemoBlResponse.Freight> freight(List<DemoBlFreight> lines, String local) {
        return lines.stream().map(line -> {
            String currency = line.currency() == null ? local : line.currency();
            return new DemoBlResponse.Freight(line.code(), line.name(), line.party(), line.side(), line.unit(), line.containerType(), line.term(), currency, plain(line.rate()), plain(line.quantity()),
                    plain(line.exchangeRate()), line.exchangeDay(), plain(line.vatPercent()), money(line.amount(), currency), money(line.localAmount(), local));
        }).toList();
    }

    default DemoBlChargeChoice toChoice(DemoBlChargeCode charge, String name) {
        return new DemoBlChargeChoice(charge, name, charge.containerUnit(), charge.looseUnit(), plain(charge.sellRate()), plain(charge.agentRate()), plain(charge.buyRate()), plain(charge.vatPercent()),
                charge.tables().stream().map(DemoBlTable::field).toList(), charge.isUsual(), charge.fee());
    }

    /** With the decimals of the currency: the database has four of each. */
    default String money(BigDecimal amount, String currency) {
        return Amounts.round(amount, currency).toPlainString();
    }

    /** Weights, volumes, rates and percentages. */
    default String plain(BigDecimal number) {
        return number == null ? null : number.stripTrailingZeros().toPlainString();
    }
}
