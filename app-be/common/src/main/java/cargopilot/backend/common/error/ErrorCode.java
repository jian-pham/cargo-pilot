package cargopilot.backend.common.error;

/**
 * One reason for a refusal. {@code common} has an enum of the general ones and a module has one of its own, in its
 * {@code domain.error} package. Each needs a text in messages/{language}, under {@link #messageKey()}.
 */
public interface ErrorCode {
    int status();

    /** What programs read. Once published it never changes. */
    String code();

    default String messageKey() {
        return "error." + code();
    }
}
