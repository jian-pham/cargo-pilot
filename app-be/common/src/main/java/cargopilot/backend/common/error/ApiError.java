package cargopilot.backend.common.error;

import java.util.List;

/**
 * Every refusal body, made by ApiErrors only. Programs read {@code code}. {@code message} is for the user, in the
 * language of the request. {@code detail} is English, for developers.
 */
public record ApiError(int status, String code, String message, String detail, List<Field> fields) {
    public record Field(String name, String code, String message) {}
}
