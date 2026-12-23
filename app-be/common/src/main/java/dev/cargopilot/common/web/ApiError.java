package dev.cargopilot.common.web;

import java.util.List;

/** Every refusal body. The frontend translates {@code code}; {@code detail} is for logs and developers. */
public record ApiError(int status, String code, String detail, List<Field> fields) {
    public record Field(String name, String code) {}

    public static ApiError of(int status, String code, String detail) {
        return new ApiError(status, code, detail, List.of());
    }

    public static ApiError validation(String detail, List<Field> fields) {
        return new ApiError(400, "validation", detail, fields);
    }
}
