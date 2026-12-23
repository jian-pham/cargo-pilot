package dev.cargopilot.common.web;

import java.util.List;
import org.springframework.http.HttpStatus;

/** A refusal the caller is meant to see. */
public class Problem extends RuntimeException {
    private final transient ApiError body;

    private Problem(HttpStatus status, String code, String detail, List<ApiError.Field> fields) {
        super(code + ": " + detail);
        body = new ApiError(status.value(), code, detail, fields);
    }

    public ApiError body() {
        return body;
    }

    public static Problem notFound(String what, Object id) {
        return new Problem(HttpStatus.NOT_FOUND, "notFound", what + " " + id + " does not exist", List.of());
    }

    public static Problem unauthorized(String code, String detail) {
        return new Problem(HttpStatus.UNAUTHORIZED, code, detail, List.of());
    }

    /** The request is well formed, but a business rule or the current state forbids it. */
    public static Problem rule(String code, String detail) {
        return new Problem(HttpStatus.CONFLICT, code, detail, List.of());
    }

    public static Problem field(String name, String code) {
        return new Problem(HttpStatus.BAD_REQUEST, "validation", name + " " + code, List.of(new ApiError.Field(name, code)));
    }

    public static void checkVersion(int expected, int actual) {
        if (expected != actual) {
            throw rule("staleVersion", "version " + expected + " was sent, the record is at " + actual);
        }
    }
}
