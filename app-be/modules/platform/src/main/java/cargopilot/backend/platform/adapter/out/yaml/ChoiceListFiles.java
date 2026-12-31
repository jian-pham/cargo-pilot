package cargopilot.backend.platform.adapter.out.yaml;

import cargopilot.backend.platform.domain.model.ChoiceListDeclarations;
import cargopilot.backend.platform.domain.model.ChoiceListDeclarations.ChoiceList;
import java.util.LinkedHashMap;
import java.util.Map;
import org.springframework.core.io.Resource;
import tools.jackson.databind.DeserializationFeature;
import tools.jackson.databind.MapperFeature;
import tools.jackson.databind.json.JsonMapper;

/** Reads choice-lists/{module}.yml. */
public final class ChoiceListFiles {
    static final String FILES = "classpath*:choice-lists/*.yml";
    private static final JsonMapper JSON = JsonMapper.builder().enable(DeserializationFeature.FAIL_ON_UNKNOWN_PROPERTIES)
            .enable(MapperFeature.ACCEPT_CASE_INSENSITIVE_ENUMS).build();

    /** One file. */
    private record Part(Map<String, ChoiceList> lists) {}

    private ChoiceListFiles() {}

    public static ChoiceListDeclarations read(Resource... files) {
        var lists = new LinkedHashMap<String, ChoiceList>();
        for (var part : YamlFiles.read(JSON, Part.class, files)) {
            part.lists().forEach((code, list) -> {
                if (lists.containsKey(code)) {
                    throw new IllegalStateException("choice list files are wrong: " + code + " is in two files");
                }
                lists.put(code, list);
            });
        }
        return new ChoiceListDeclarations(lists);
    }
}
