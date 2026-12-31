package cargopilot.backend.common.history;

import cargopilot.backend.common.time.UserTime;

/** One action of a user. {@code errorCode} is null when it was done. */
public record ActivityResponse(long id, UserTime at, String loginId, String userName, String office, String screen, String apiMethod, String apiPath,
        String traceId, String module, String entity, Long recordId, String recordCode, ActivityAction action, Integer status, String errorCode,
        Long durationMs, String clientIp) {}
