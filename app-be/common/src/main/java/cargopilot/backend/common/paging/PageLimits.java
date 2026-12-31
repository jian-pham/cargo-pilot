package cargopilot.backend.common.paging;

/** Limits of every list, in one place. Constants, because the annotations of PageQuery need them. */
public final class PageLimits {
    public static final int FIRST_PAGE = 0;
    public static final int DEFAULT_SIZE = 50;
    public static final int MAX_SIZE = 200;
    public static final int MAX_SEARCH_LENGTH = 100;

    private PageLimits() {}
}
