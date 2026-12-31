package cargopilot.backend.common.history;

import java.time.Instant;

/**
 * Which actions. What is null does not matter.
 *
 * @param before the first moment that is no longer wanted
 * @param result {@link #DONE}, {@link #REFUSED}, or the code of a refusal
 */
public record ActivitySearch(Instant from, Instant before, String loginId, String screen, ActivityAction action, String result) {
    public static final String DONE = "done";
    public static final String REFUSED = "refused";
}
