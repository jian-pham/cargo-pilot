package cargopilot.backend.trial.application.service.logic;

import cargopilot.backend.common.logic.OptionLogic;
import cargopilot.backend.common.logic.port.CompanyLogic;
import cargopilot.backend.trial.domain.model.Amounts;
import cargopilot.backend.trial.domain.model.BillLine;
import cargopilot.backend.trial.domain.model.BillLogic;
import cargopilot.backend.trial.domain.model.VatLine;
import cargopilot.backend.trial.domain.model.VatWay;
import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.TreeMap;

/** How VAT gets into a bill. The only class that knows the choices of a company about it. */
@OptionLogic
public class VatCalculation {
    private static final BigDecimal HUNDRED = BigDecimal.valueOf(100);

    private final CompanyLogic logic;

    VatCalculation(CompanyLogic logic) {
        this.logic = logic;
    }

    /** For a new bill. A stored one has its own. */
    public VatWay today() {
        return logic.get(BillLogic.VAT);
    }

    /** @param typed by the user. Only counts by hand, and is null while it is missing */
    public List<VatLine> linesOf(VatWay way, String currency, List<BillLine> lines, BigDecimal typed) {
        return switch (way) {
            case BY_HAND -> List.of(new VatLine(null, Amounts.sum(lines, BillLine::amount), typed == null ? BigDecimal.ZERO : typed));
            case ONE_LINE -> List.of(lineOf(null, currency, lines));
            case PER_RATE -> {
                // 10 and 10.00 are one percentage, so they are compared and not looked up as they were typed.
                var byPercent = new TreeMap<BigDecimal, List<BillLine>>(Comparator.naturalOrder());
                lines.forEach(line -> byPercent.computeIfAbsent(line.vatPercent(), percent -> new ArrayList<>()).add(line));
                yield byPercent.entrySet().stream().map(group -> lineOf(group.getKey(), currency, group.getValue())).toList();
            }
        };
    }

    /** Each line of the bill is rounded and then added (ADR 0020), so every way gives the same total. */
    private static VatLine lineOf(BigDecimal percent, String currency, List<BillLine> lines) {
        return new VatLine(percent, Amounts.sum(lines, BillLine::amount),
                Amounts.sum(lines, line -> Amounts.round(line.amount().multiply(line.vatPercent()).divide(HUNDRED), currency)));
    }
}
