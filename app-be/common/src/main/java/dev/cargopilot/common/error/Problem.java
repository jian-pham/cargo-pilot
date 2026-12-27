package dev.cargopilot.common.error;

import java.util.List;
import java.util.stream.Collectors;

/** A refusal the caller is meant to see. The detail is English, for the log; the user reads the text of the code. */
public class Problem extends RuntimeException {
    private final transient ErrorCode error;
    private final transient List<FieldError> fields;
    private final transient Object[] values;

    private Problem(ErrorCode error, String detail, List<FieldError> fields, Object... values) {
        super(detail);
        this.error = error;
        this.fields = fields;
        this.values = values;
    }

    ErrorCode error() {
        return error;
    }

    List<FieldError> fields() {
        return fields;
    }

    Object[] values() {
        return values;
    }

    /** Any refusal. {@code values} fill {0}, {1} in the text of the code. */
    public static Problem of(ErrorCode error, String detail, Object... values) {
        return new Problem(error, detail, List.of(), values);
    }

    public static Problem notFound(String what, Object id) {
        return of(CommonError.NOT_FOUND, what + " " + id + " does not exist");
    }

    /** A rule about one field that an annotation cannot check. Its text is field.{code}. */
    public static Problem field(String name, String code, Object... values) {
        return new Problem(CommonError.VALIDATION, name + " " + code, List.of(FieldError.of(name, code, values)));
    }

    /** Several fields at once. There must be one at least. */
    public static Problem fields(List<FieldError> fields) {
        return new Problem(CommonError.VALIDATION, fields.stream().map(field -> field.name() + " " + field.code()).collect(Collectors.joining(", ")), List.copyOf(fields));
    }

    /**
     * The same refusal, said of one row of a whole table: {@code changed[3].name}.
     *
     * @param otherwise the field that a refusal without one is said of
     */
    public List<FieldError> inRow(String row, String otherwise) {
        if (fields.isEmpty()) {
            return List.of(FieldError.of(row + "." + otherwise, error.code(), values));
        }
        return fields.stream().map(field -> new FieldError(row + "." + field.name(), field.code(), field.values(), field.said())).toList();
    }

    /** Nothing is saved, and the caller may send the same again and pass over these. */
    public static Problem warnings(List<FieldError> warnings) {
        return new Problem(CommonError.WARNINGS_TO_ACCEPT, warnings.size() + " warnings were not accepted", List.copyOf(warnings));
    }

    /** Several records at once: the fields say which of them somebody else changed first. */
    public static Problem stale(List<FieldError> rows) {
        return new Problem(CommonError.STALE_VERSION, rows.size() + " of the records were changed by someone else", List.copyOf(rows));
    }

    public static void checkVersion(int expected, int actual) {
        if (expected != actual) {
            throw of(CommonError.STALE_VERSION, "version " + expected + " was sent, the record is at " + actual);
        }
    }
}
