package cargopilot.backend.common.paging;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Size;
import java.util.function.IntSupplier;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;

/** What every list accepts: ?q=&page=0&size=50 */
public record PageQuery(
        @Size(max = PageLimits.MAX_SEARCH_LENGTH) String q,
        @Min(PageLimits.FIRST_PAGE) Integer page,
        @Min(1) @Max(PageLimits.MAX_SIZE) Integer size) {
    public PageQuery {
        q = q == null ? "" : q.strip();
        page = page == null ? PageLimits.FIRST_PAGE : page;
    }

    @Override
    public Integer size() {
        return size == null ? PageLimits.DEFAULT_SIZE : size;
    }

    /** With this many rows, unless the caller said how many. */
    public PageQuery orSize(IntSupplier rows) {
        return size == null ? new PageQuery(q, page, rows.getAsInt()) : this;
    }

    /** A contains-pattern for ILIKE, with the user's own wildcards escaped. */
    public String like() {
        return "%" + q.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_") + "%";
    }

    /** The order is required: without one, a row can appear on two pages or on none. End it with a unique column. */
    public Pageable toPageable(Sort sort) {
        // JPA counts rows in an int. A page beyond that is empty anyway, so stop at the last one it can ask for.
        return PageRequest.of(Math.min(page, Integer.MAX_VALUE / size()), size(), sort);
    }
}
