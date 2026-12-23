package dev.cargopilot.common.web;

import java.util.List;

/** A refusal the caller is meant to see. */
public class Problem extends RuntimeException {
    private final transient ApiError body;

    private Problem(ApiError body) {
        super(body.code() + ": " + body.detail());
        this.body = body;
    }

    public ApiError body() {
        return body;
    }

    public static Problem notFound(String what, Object id) {
        return new Problem(ApiError.of(404, "notFound", what + " " + id + " does not exist"));
    }

    public static Problem unauthorized(String code, String detail) {
        return new Problem(ApiError.of(401, code, detail));
    }

    /** The request is well formed, but a business rule or the current state forbids it. */
    public static Problem rule(String code, String detail) {
        return new Problem(ApiError.of(409, code, detail));
    }

    public static Problem field(String name, String code) {
        return new Problem(ApiError.validation(name + " " + code, List.of(new ApiError.Field(name, code))));
    }

    public static void checkVersion(int expected, int actual) {
        if (expected != actual) {
            throw rule("staleVersion", "version " + expected + " was sent, the record is at " + actual);
        }
    }
}
