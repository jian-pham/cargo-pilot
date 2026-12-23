package dev.cargopilot.common.web;

/** Every success body. {@code meta} is present for paged lists only. */
public record Envelope<T>(T data, PageMeta meta) {
    public record PageMeta(int page, int size, long total) {}

    public static <T> Envelope<T> of(T data) {
        return new Envelope<>(data, null);
    }
}
