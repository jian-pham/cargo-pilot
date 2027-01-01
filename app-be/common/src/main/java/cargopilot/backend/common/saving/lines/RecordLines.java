package cargopilot.backend.common.saving.lines;

import cargopilot.backend.common.error.FieldError;
import cargopilot.backend.common.error.Problem;
import cargopilot.backend.common.persistence.BaseEntity;
import cargopilot.backend.common.persistence.RecordLine;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.function.BiConsumer;
import java.util.function.Function;

/** Brings the lines of a record to what was sent (ADR 0043). Called in {@code create} and {@code change} of its steps. */
public final class RecordLines {
    private RecordLines() {}

    /**
     * Keeps a line whose id was sent, adds one without an id, removes the rest, and puts them in the order that was sent. The caller never says what it changed.
     * The version of the record rises, also when nothing changed: otherwise two users who each change a line would overwrite each other, and an option may still change one.
     *
     * @param field the name of the list as it is sent, such as {@code lines}. An id of another record, or one that is sent twice, is refused there
     * @param stored the list of the record itself
     * @param make a new line of the record
     * @param fill copies what was sent to a line
     */
    public static <R extends BaseEntity, L extends RecordLine, S extends SentLine> void merge(String field, R record, List<L> stored, List<S> sent, Function<R, L> make, BiConsumer<L, S> fill) {
        var known = new HashMap<Long, L>();
        stored.forEach(line -> known.put(line.getId(), line));
        var lines = new ArrayList<L>();
        var wrong = new ArrayList<FieldError>();
        for (S one : sent) {
            // Taken out, so that a second line with the same id finds none.
            L line = one.id() == null ? make.apply(record) : known.remove(one.id());
            if (line == null) {
                wrong.add(FieldError.of(field + "[" + lines.size() + "].id", FieldError.INVALID));
            }
            lines.add(line);
        }
        if (!wrong.isEmpty()) {
            throw Problem.fields(wrong);
        }
        for (int i = 0; i < lines.size(); i++) {
            fill.accept(lines.get(i), sent.get(i));
            lines.get(i).setPlace(i);
        }
        stored.clear();
        stored.addAll(lines);
        record.touch();
    }
}
