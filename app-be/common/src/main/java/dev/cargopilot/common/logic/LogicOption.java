package dev.cargopilot.common.logic;

import java.math.BigDecimal;
import java.util.Arrays;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.function.Function;

/**
 * One decision that companies make differently, such as how VAT gets into a bill (ADR 0036). The system administrator chooses for each
 * company. Only the one class that makes the decision may read it: LogicOptionsTest looks.
 *
 * @param <T> an enum that names the choices, or a number
 */
public final class LogicOption<T> {
    private static final int MOST_DECIMALS = 4;

    private final String name;
    private final T initial;
    private final List<String> choices;
    private final BigDecimal min;
    private final BigDecimal max;
    private final Set<String> programs;
    private final Function<String, Optional<T>> reader;

    private LogicOption(String name, T initial, List<String> choices, BigDecimal min, BigDecimal max, Set<String> programs, Function<String, Optional<T>> reader) {
        this.name = name;
        this.initial = initial;
        this.choices = choices;
        this.min = min;
        this.max = max;
        this.programs = programs;
        this.reader = reader;
    }

    /**
     * @param initial what counts for a company without a choice
     * @param programs that show what is decided
     */
    public static <E extends Enum<E>> LogicOption<E> choice(String name, E initial, String... programs) {
        var all = initial.getDeclaringClass().getEnumConstants();
        return new LogicOption<>(name, initial, Arrays.stream(all).map(Enum::name).toList(), null, null, Set.of(programs),
                text -> Arrays.stream(all).filter(one -> one.name().equals(text)).findFirst());
    }

    public static LogicOption<BigDecimal> number(String name, String initial, String min, String max, String... programs) {
        var least = new BigDecimal(min);
        var most = new BigDecimal(max);
        return new LogicOption<>(name, new BigDecimal(initial), List.of(), least, most, Set.of(programs), text -> number(text, least, most));
    }

    private static Optional<BigDecimal> number(String text, BigDecimal min, BigDecimal max) {
        try {
            var number = new BigDecimal(text.trim()).stripTrailingZeros();
            return number.scale() <= MOST_DECIMALS && number.compareTo(min) >= 0 && number.compareTo(max) <= 0 ? Optional.of(number) : Optional.empty();
        } catch (NumberFormatException | ArithmeticException e) {
            // The second for an exponent that no number can have.
            return Optional.empty();
        }
    }

    public String name() {
        return name;
    }

    public T initial() {
        return initial;
    }

    /** Empty for a number. */
    public List<String> choices() {
        return choices;
    }

    public BigDecimal min() {
        return min;
    }

    public BigDecimal max() {
        return max;
    }

    public Set<String> programs() {
        return programs;
    }

    /** Empty for a text that is no value of this option. */
    public Optional<T> read(String text) {
        return reader.apply(text);
    }

    /** As it is stored: one number has one text. */
    public String write(T value) {
        return value instanceof BigDecimal number ? number.stripTrailingZeros().toPlainString() : String.valueOf(value);
    }

    /** As {@link #write}, of a text that somebody sent. Empty when it is no value of this option. */
    Optional<String> tidy(String text) {
        return read(text).map(this::write);
    }

    @Override
    public String toString() {
        return name;
    }
}
