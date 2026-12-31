package cargopilot.backend.common.web;

import cargopilot.backend.common.paging.PageResult;
import java.util.List;

/** Every success body. {@code meta} is present for paged lists only. Made by the factories below, not by {@code new}. */
public record Envelope<T>(T data, PageMeta meta) {
    public record PageMeta(int page, int size, long total) {}

    /** One record, or any answer that has no pages. */
    public static <T> Envelope<T> of(T data) {
        return new Envelope<>(data, null);
    }

    public static <T> Envelope<List<T>> page(PageResult<T> result) {
        return new Envelope<>(result.items(), new PageMeta(result.page(), result.size(), result.total()));
    }
}
