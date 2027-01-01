package cargopilot.backend.common.saving.lines;

/** A line as the caller sends it. */
public interface SentLine {
    /** Null for a new one. */
    Long id();
}
