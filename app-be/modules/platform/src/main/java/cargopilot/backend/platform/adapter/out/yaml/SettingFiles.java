package cargopilot.backend.platform.adapter.out.yaml;

import cargopilot.backend.platform.domain.model.Setting;
import cargopilot.backend.platform.domain.model.SettingDeclarations;
import cargopilot.backend.platform.domain.model.SettingDeclarations.Place;
import java.util.LinkedHashMap;
import java.util.Map;
import org.springframework.core.io.Resource;
import tools.jackson.databind.DeserializationFeature;
import tools.jackson.databind.json.JsonMapper;

/** Reads settings/{module}.yml. */
public final class SettingFiles {
    static final String FILES = "classpath*:settings/*.yml";
    private static final JsonMapper JSON = JsonMapper.builder().enable(DeserializationFeature.FAIL_ON_UNKNOWN_PROPERTIES).build();

    /** One file. Only all of them together can be checked, because a screen may use the block of another module. */
    private record Part(Map<String, Map<String, Setting>> blocks, Map<String, Place> places, Map<String, Place> popups) {}

    private SettingFiles() {}

    public static SettingDeclarations read(Resource... files) {
        var blocks = new LinkedHashMap<String, Map<String, Setting>>();
        var places = new LinkedHashMap<String, Place>();
        var popups = new LinkedHashMap<String, Place>();
        for (var part : YamlFiles.read(JSON, Part.class, files)) {
            add(blocks, part.blocks());
            add(places, part.places());
            add(popups, part.popups());
        }
        return new SettingDeclarations(blocks, places, popups);
    }

    private static <T> void add(Map<String, T> all, Map<String, T> some) {
        if (some != null) {
            some.forEach((name, value) -> {
                if (all.put(name, value) != null) {
                    throw new IllegalStateException("settings files are wrong: " + name + " is in two files");
                }
            });
        }
    }
}
