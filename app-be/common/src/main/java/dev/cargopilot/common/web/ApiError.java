package dev.cargopilot.common.web;

import java.util.List;

/** Every refusal body. The frontend translates {@code code}; {@code detail} is for logs and developers. */
public record ApiError(int status, String code, String detail, List<Field> fields) {
    public record Field(String name, String code) {}
}
