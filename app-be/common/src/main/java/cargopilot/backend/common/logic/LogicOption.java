package cargopilot.backend.common.logic;

import java.math.BigDecimal;
import java.util.Arrays;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;
import java.util.stream.Stream;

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
    /** The default where another one is usual, by the code of the country. */
    private final Map<String, T> countries;
    private final boolean screenOnly;
    private final boolean ofToday;
    private final boolean shown;

    private LogicOption(String name, T initial, List<String> choices, BigDecimal min, BigDecimal max, Set<String> programs, Function<String, Optional<T>> reader,
            Map<String, T> countries, boolean screenOnly, boolean ofToday, boolean shown) {
        this.name = name;
        this.initial = initial;
        this.choices = choices;
        this.min = min;
        this.max = max;
        this.programs = programs;
        this.reader = reader;
        this.countries = countries;
        this.screenOnly = screenOnly;
        this.ofToday = ofToday;
        this.shown = shown;
    }

    /**
     * @param initial what counts for a company without a choice
     * @param programs that show what is decided
     */
    public static <E extends Enum<E>> LogicOption<E> choice(String name, E initial, String... programs) {
        var all = initial.getDeclaringClass().getEnumConstants();
        return new LogicOption<>(name, initial, Arrays.stream(all).map(Enum::name).toList(), null, null, Set.of(programs),
                text -> Arrays.stream(all).filter(one -> one.name().equals(text)).findFirst(), Map.of(), false, false, false);
    }

    public static LogicOption<BigDecimal> number(String name, String initial, String min, String max, String... programs) {
        var least = new BigDecimal(min);
        var most = new BigDecimal(max);
        return new LogicOption<>(name, new BigDecimal(initial), List.of(), least, most, Set.of(programs), text -> number(text, least, most), Map.of(), false, false, false);
    }

    /** Companies of this country start with another choice than the product. */
    public LogicOption<T> in(String country, T usual) {
        var all = Stream.concat(countries.entrySet().stream(), Stream.of(Map.entry(country, usual))).collect(Collectors.toUnmodifiableMap(Map.Entry::getKey, Map.Entry::getValue));
        return new LogicOption<>(name, initial, choices, min, max, programs, reader, all, screenOnly, ofToday, shown);
    }

    /** It only changes what the screens show, ask, or do next (ADR 0038). No class of the backend reads it, and no record keeps it. */
    public LogicOption<T> onScreen() {
        return new LogicOption<>(name, initial, choices, min, max, programs, reader, countries, true, ofToday, shown);
    }

    /**
     * A stored record follows what the company chooses today, instead of the choice that it was made with (ADR 0039). For what only allows or refuses, such as whether
     * a customer above the limit is refused. What calculates an amount is kept, which is the rule without this.
     */
    public LogicOption<T> asOfToday() {
        return new LogicOption<>(name, initial, choices, min, max, programs, reader, countries, screenOnly, true, shown);
    }

    /** The screens are told this number, to follow it as a limit (ADR 0040). Without this it is for the backend alone. */
    public LogicOption<T> shown() {
        return new LogicOption<>(name, initial, choices, min, max, programs, reader, countries, screenOnly, ofToday, true);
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

    /** What counts for a company of this country without a choice of its own. */
    public T initialIn(String country) {
        return country == null ? initial : countries.getOrDefault(country, initial);
    }

    public boolean isScreenOnly() {
        return screenOnly;
    }

    /** Whether the screens are told what counts. Of a number only when it says so. */
    boolean isTold() {
        return shown || !choices.isEmpty();
    }

    /** Whether a record that {@link KeepsChoices} is made with its choice and stays with it. */
    public boolean isKept() {
        return !ofToday && !screenOnly;
    }

    /** @throws IllegalStateException when the record keeps a choice that this version does not know: it never counts as another one */
    public T keptBy(KeepsChoices record) {
        String kept = record.getChoices().get(name);
        return kept == null ? initial : read(kept).orElseThrow(() -> new IllegalStateException("a record keeps " + kept + " for " + name + ", which this version does not know"));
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
