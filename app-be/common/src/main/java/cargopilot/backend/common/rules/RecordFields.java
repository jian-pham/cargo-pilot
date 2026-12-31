package cargopilot.backend.common.rules;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.function.BiConsumer;
import java.util.function.Function;
import java.util.function.Predicate;

/**
 * The fields of a record that rules can ask and fill in. Each value is a text, and an empty one when there is none.
 * Their names are those of the request.
 */
public final class RecordFields<E> {
    /** What a condition of a yes or no can ask for. */
    private static final List<String> YES_NO = List.of("true", "false");

    /** @param values the only ones it can have, or empty when it is a free text */
    public record Field<E>(String name, List<String> values, Function<E, String> read, BiConsumer<E, String> write) {
        /** Not one that the source works out or that may never change. */
        public boolean canBeFilled() {
            return write != null;
        }
    }

    private final String program;
    private final Class<?> request;
    private final List<Field<E>> fields = new ArrayList<>();

    private RecordFields(String program, Class<?> request) {
        this.program = program;
        this.request = request;
    }

    /**
     * @param program whose rules count
     * @param request its annotations say what a field may hold, so a rule cannot fill in what a user could not type
     */
    public static <E> RecordFields<E> of(String program, Class<?> request) {
        return new RecordFields<>(program, request);
    }

    /** A record without rules. */
    public static <E> RecordFields<E> none() {
        return new RecordFields<>(null, null);
    }

    /** A text that can only be asked. */
    public RecordFields<E> text(String name, Function<E, String> read) {
        return text(name, read, null);
    }

    public RecordFields<E> text(String name, Function<E, String> read, BiConsumer<E, String> write) {
        fields.add(new Field<>(name, List.of(), read, write));
        return this;
    }

    /** It is never empty, so there is nothing to fill in. */
    public RecordFields<E> yesNo(String name, Predicate<E> read) {
        fields.add(new Field<>(name, YES_NO, record -> String.valueOf(read.test(record)), null));
        return this;
    }

    /** Null for a record without rules. */
    public String program() {
        return program;
    }

    public Class<?> request() {
        return request;
    }

    public List<Field<E>> all() {
        return List.copyOf(fields);
    }

    public Optional<Field<E>> find(String name) {
        return fields.stream().filter(field -> field.name().equals(name)).findFirst();
    }

    public Map<String, String> valuesOf(E record) {
        var values = new LinkedHashMap<String, String>();
        fields.forEach(field -> values.put(field.name(), Objects.requireNonNullElse(field.read().apply(record), "")));
        return values;
    }

    public void fill(E record, String name, String value) {
        find(name).filter(Field::canBeFilled).orElseThrow().write().accept(record, value);
    }
}
