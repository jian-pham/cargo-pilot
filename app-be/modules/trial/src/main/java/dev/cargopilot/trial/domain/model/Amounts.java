package dev.cargopilot.trial.domain.model;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.Currency;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

/** Decimals belong to the currency, and a half is rounded away from zero (ADR 0020). The only place that rounds. */
public final class Amounts {
    /** Those that are no money of a country, such as gold, have no decimals. */
    private static final Map<String, Integer> DECIMALS = Currency.getAvailableCurrencies().stream().filter(currency -> currency.getDefaultFractionDigits() >= 0)
            .collect(Collectors.toUnmodifiableMap(Currency::getCurrencyCode, Currency::getDefaultFractionDigits));

    private Amounts() {}

    /** False for null too. */
    public static boolean isCurrency(String code) {
        return code != null && DECIMALS.containsKey(code);
    }

    public static int decimalsOf(String currency) {
        return DECIMALS.get(currency);
    }

    public static BigDecimal round(BigDecimal amount, String currency) {
        return amount.setScale(decimalsOf(currency), RoundingMode.HALF_UP);
    }

    /** 100, 100.00 and 1E+2 are one amount, and records compare the digits. */
    public static BigDecimal plain(BigDecimal number) {
        if (number == null) {
            return null;
        }
        var stripped = number.stripTrailingZeros();
        return stripped.scale() < 0 ? stripped.setScale(0) : stripped;
    }

    public static <T> BigDecimal sum(Iterable<T> items, Function<T, BigDecimal> amount) {
        var sum = BigDecimal.ZERO;
        for (T item : items) {
            sum = sum.add(amount.apply(item));
        }
        return sum;
    }
}
