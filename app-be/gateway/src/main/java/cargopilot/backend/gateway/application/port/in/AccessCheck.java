package cargopilot.backend.gateway.application.port.in;

/** Decides whether a request may go on to the routes. The application checks the token again (ADR 0008). */
public interface AccessCheck {
    /**
     * @param path as sent, which is also what is passed on
     * @param decodedPath as the application reads it: decoded, and with its ".." resolved
     * @param authorization the header, or null
     */
    Access of(String path, String decodedPath, String authorization);
}
