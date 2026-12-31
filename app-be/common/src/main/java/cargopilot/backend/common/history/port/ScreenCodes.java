package cargopilot.backend.common.history.port;

/** The screens of the current company. The platform module supplies it. */
public interface ScreenCodes {
    boolean exists(String code);
}
