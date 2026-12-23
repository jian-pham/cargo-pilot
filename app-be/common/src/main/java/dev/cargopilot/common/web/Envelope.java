package dev.cargopilot.common.web;

import java.util.List;

/** Every success body. {@code meta} is present for paged lists only. Made by the factories below, not by {@code new}. */
public record Envelope<T>(T data, PageMeta meta) {
    public record PageMeta(int page, int size, long total) {}

    /** One record, or any answer that has no pages. */
    public static <T> Envelope<T> of(T data) {
        return new Envelope<>(data, null);
    }

    /** One page of a list. {@code total} counts all matching rows, not only this page. */
    public static <T> Envelope<List<T>> page(PageQuery query, List<T> rows, long total) {
        return new Envelope<>(rows, new PageMeta(query.page(), query.size(), total));
    }
}
