package cargopilot.backend.common.paging;

import java.util.List;
import java.util.function.Function;
import org.springframework.data.domain.Page;

/** One page, as a service answers it. {@code total} counts all matching rows, not only these. Knows nothing of HTTP. */
public record PageResult<T>(List<T> items, int page, int size, long total) {
    /** Page and size are the ones that were asked for, even where the database was asked for less. */
    public static <E, T> PageResult<T> of(PageQuery query, Page<E> found, Function<E, T> mapper) {
        return new PageResult<>(found.map(mapper).getContent(), query.page(), query.size(), found.getTotalElements());
    }

    /** @param items made of {@code found} already, one for each */
    public static <T> PageResult<T> of(PageQuery query, Page<?> found, List<T> items) {
        return new PageResult<>(items, query.page(), query.size(), found.getTotalElements());
    }
}
