package dev.cargopilot.common.web;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Size;

/** Query parameters every list endpoint accepts: ?q=&page=0&size=50 */
public record PageQuery(@Size(max = 100) String q, @Min(0) Integer page, @Min(1) @Max(200) Integer size) {
    public PageQuery {
        q = q == null ? "" : q.strip();
        page = page == null ? 0 : page;
        size = size == null ? 50 : size;
    }

    /** A contains-pattern for ILIKE, with the user's own wildcards escaped. */
    public String like() {
        return "%" + q.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_") + "%";
    }

    public long offset() {
        return (long) page * size;
    }

    public Envelope.PageMeta meta(long total) {
        return new Envelope.PageMeta(page, size, total);
    }
}
