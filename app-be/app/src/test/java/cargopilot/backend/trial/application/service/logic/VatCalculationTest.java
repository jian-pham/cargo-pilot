package cargopilot.backend.trial.application.service.logic;

import static org.assertj.core.api.Assertions.assertThat;

import cargopilot.backend.trial.domain.model.Amounts;
import cargopilot.backend.trial.domain.model.BillLine;
import cargopilot.backend.trial.domain.model.VatLine;
import cargopilot.backend.trial.domain.model.VatWay;
import java.math.BigDecimal;
import java.util.Arrays;
import java.util.List;
import org.junit.jupiter.api.Test;

/** Every way of VAT, with the amounts that show a difference. */
class VatCalculationTest {
    private final VatCalculation vat = new VatCalculation(null);

    private static BigDecimal n(String number) {
        return number == null ? null : new BigDecimal(number);
    }

    /** Amount and percentage, one after the other. */
    private static List<BillLine> lines(String... values) {
        return java.util.stream.IntStream.range(0, values.length / 2).mapToObj(i -> new BillLine("x", n(values[2 * i]), n(values[2 * i + 1]))).toList();
    }

    private String of(VatWay way, String currency, String typed, List<BillLine> lines) {
        return vat.linesOf(way, currency, lines, n(typed)).stream()
                .map(line -> (line.percent() == null ? "-" : line.percent().toPlainString()) + " of " + line.base().toPlainString() + " = " + line.amount().toPlainString()).toList().toString();
    }

    @Test
    void eachWayMakesItsLines() {
        var lines = lines("100.00", "10", "50.00", "8", "20.00", "10.00", "30.00", "0");
        assertThat(of(VatWay.BY_HAND, "USD", "13.37", lines)).isEqualTo("[- of 200 = 13.37]");
        assertThat(of(VatWay.ONE_LINE, "USD", null, lines)).isEqualTo("[- of 200 = 16]");
        // 10 and 10.00 are one percentage, and a line without VAT is still named.
        assertThat(of(VatWay.PER_RATE, "USD", null, lines)).isEqualTo("[0 of 30 = 0, 8 of 50 = 4, 10 of 120 = 12]");
    }

    /** Three lines of 0.05 at 10 % are 0.01 each, and 0.02 when only the sum is rounded. */
    @Test
    void eachLineIsRoundedForItsCurrencySoBothAutomaticWaysAgree() {
        var small = lines("0.05", "10", "0.05", "10", "0.05", "8");
        for (var way : Arrays.asList(VatWay.ONE_LINE, VatWay.PER_RATE)) {
            assertThat(Amounts.sum(vat.linesOf(way, "USD", small, null), VatLine::amount)).as(way.name()).isEqualByComparingTo("0.02");
            assertThat(Amounts.sum(vat.linesOf(way, "VND", lines("105", "10", "104", "10"), null), VatLine::amount)).as(way.name()).isEqualByComparingTo("21");
        }
    }

    @Test
    void whatIsNotTypedYetIsNothing() {
        assertThat(of(VatWay.BY_HAND, "USD", null, lines("10.00", "10"))).isEqualTo("[- of 10 = 0]");
    }
}
