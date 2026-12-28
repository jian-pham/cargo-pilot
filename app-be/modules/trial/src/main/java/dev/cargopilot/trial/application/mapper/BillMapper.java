package dev.cargopilot.trial.application.mapper;

import dev.cargopilot.common.mapping.TextCleaner;
import dev.cargopilot.common.time.TimeMapper;
import dev.cargopilot.master.api.PartnerRef;
import dev.cargopilot.trial.application.dto.BillRequest;
import dev.cargopilot.trial.application.dto.BillResponse;
import dev.cargopilot.trial.domain.model.Amounts;
import dev.cargopilot.trial.domain.model.Bill;
import dev.cargopilot.trial.domain.model.VatLine;
import java.math.BigDecimal;
import java.util.List;
import org.mapstruct.BeanMapping;
import org.mapstruct.Context;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.MappingTarget;
import org.mapstruct.Named;
import org.mapstruct.ReportingPolicy;

@Mapper(uses = {TextCleaner.class, TimeMapper.class})
public interface BillMapper {
    /** Replaces every field a caller may set. What is worked out is set by the save. */
    @BeanMapping(unmappedTargetPolicy = ReportingPolicy.IGNORE)
    @Mapping(target = "typedVat", source = "vat")
    @Mapping(target = "vat", ignore = true)
    void update(@MappingTarget Bill bill, BillRequest request);

    @Mapping(target = "id", source = "bill.id")
    @Mapping(target = "customerCode", source = "customer.code")
    @Mapping(target = "customerName", source = "customer.name")
    @Mapping(target = "rate", source = "bill.rate", qualifiedByName = "plain")
    @Mapping(target = "vatLines", expression = "java(vatLines(bill.getVatLines(), currency))")
    @Mapping(target = "lines", expression = "java(lines(bill, currency))")
    @Mapping(target = "localTotal", expression = "java(money(bill.getLocalTotal(), localCurrency))")
    @Mapping(target = "localCurrency", source = "localCurrency")
    BillResponse toResponse(Bill bill, PartnerRef customer, String localCurrency, @Context String currency);

    default List<BillResponse.Line> lines(Bill bill, String currency) {
        return bill.getLines().stream().map(line -> new BillResponse.Line(line.description(), money(line.amount(), currency), plain(line.vatPercent()))).toList();
    }

    default List<BillResponse.Vat> vatLines(List<VatLine> lines, String currency) {
        return lines.stream().map(line -> new BillResponse.Vat(plain(line.percent()), money(line.base(), currency), money(line.amount(), currency))).toList();
    }

    /** With the decimals of the currency: the database has four of each. */
    default String money(BigDecimal amount, @Context String currency) {
        return Amounts.round(amount, currency).toPlainString();
    }

    /** Without the zeros that the database adds. */
    @Named("plain")
    default String plain(BigDecimal number) {
        return number == null ? null : number.stripTrailingZeros().toPlainString();
    }
}
