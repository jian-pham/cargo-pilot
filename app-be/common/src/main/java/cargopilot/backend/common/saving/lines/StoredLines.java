package cargopilot.backend.common.saving.lines;

import cargopilot.backend.common.persistence.RecordLine;
import java.lang.reflect.RecordComponent;
import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.function.Function;

/**
 * The lines of a record as they were before a save. Made in {@code remember} and asked in {@code check} and {@code after}, by the record itself or an option (ADR 0043).
 * A line is an entity that is changed where it stands, so this keeps copies.
 *
 * @param <V> the values of a line that count as a change. 100 and 100.00 are the same amount
 */
public final class StoredLines<L extends RecordLine, V extends Record> {
    /** In the order of the lines. */
    private final Map<Long, V> before = new LinkedHashMap<>();
    private final Function<L, V> values;

    private StoredLines(Function<L, V> values) {
        this.values = values;
    }

    public static <L extends RecordLine, V extends Record> StoredLines<L, V> of(List<L> lines, Function<L, V> values) {
        var stored = new StoredLines<>(values);
        lines.forEach(line -> stored.before.put(line.getId(), values.apply(line)));
        return stored;
    }

    /**
     * What became of them. Ask again in {@code after}: a new line from {@code check} may be another object by then, and only the one in the list has its id.
     * Another place in the list is no change.
     */
    public Changes<L, V> compare(List<L> now) {
        var gone = new LinkedHashMap<>(before);
        var added = new ArrayList<L>();
        var changed = new ArrayList<Changed<L, V>>();
        for (L line : now) {
            V old = line.getId() == null ? null : gone.remove(line.getId());
            if (old == null) {
                added.add(line);
            } else if (!isSame(old, values.apply(line))) {
                changed.add(new Changed<>(line, old));
            }
        }
        return new Changes<>(added, changed, gone.entrySet().stream().map(line -> new Removed<>(line.getKey(), line.getValue())).toList());
    }

    /** The database gives an amount all its decimals, and a record compares the digits: every line would be a change. */
    private static boolean isSame(Record one, Record other) {
        return Arrays.stream(one.getClass().getRecordComponents()).allMatch(part -> isSame(valueOf(part, one), valueOf(part, other)));
    }

    private static boolean isSame(Object one, Object other) {
        return one instanceof BigDecimal amount && other instanceof BigDecimal another ? amount.compareTo(another) == 0 : Objects.equals(one, other);
    }

    private static Object valueOf(RecordComponent part, Record record) {
        try {
            part.getAccessor().setAccessible(true);
            return part.getAccessor().invoke(record);
        } catch (ReflectiveOperationException e) {
            throw new IllegalStateException("cannot read " + part + " of " + record.getClass().getName(), e);
        }
    }

    public record Changes<L, V>(List<L> added, List<Changed<L, V>> changed, List<Removed<V>> removed) {}

    public record Changed<L, V>(L line, V before) {}

    public record Removed<V>(long id, V before) {}
}
