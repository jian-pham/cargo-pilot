package cargopilot.backend.catalog.application.service.audit;

import java.util.Map;
import java.util.stream.Collectors;

/** How a value with parts of its own is written in the log, whose values are flat. */
public final class AuditTexts {
    private AuditTexts() {}

    /** A record without its fields that are empty. */
    public static String withoutEmpty(Object value) {
        return value.toString().replaceAll("\\w+=(null|\\[]|\\{}|)(, |(?=]))", "");
    }

    /** Such as "ja: …, vi: …". */
    public static String names(Map<String, String> names) {
        return names.entrySet().stream().sorted(Map.Entry.comparingByKey()).map(name -> name.getKey() + ": " + name.getValue()).collect(Collectors.joining(", "));
    }
}
