package dev.cargopilot.platform.config;

import dev.cargopilot.platform.constant.ChoiceListKind;
import java.io.IOException;
import java.io.UncheckedIOException;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.springframework.core.io.Resource;
import org.springframework.core.io.support.PathMatchingResourcePatternResolver;
import org.yaml.snakeyaml.LoaderOptions;
import org.yaml.snakeyaml.Yaml;
import org.yaml.snakeyaml.constructor.SafeConstructor;
import tools.jackson.databind.DeserializationFeature;
import tools.jackson.databind.MapperFeature;
import tools.jackson.databind.json.JsonMapper;

/**
 * The choice lists that the product has, as the modules declare them in choice-lists/{module}.yml. The choices themselves stand in
 * migrations. A mistake in a file stops the start.
 *
 * @param lists by code
 */
public record ChoiceListDeclarations(Map<String, ChoiceList> lists) {
    private static final String FILES = "classpath*:choice-lists/*.yml";
    private static final JsonMapper JSON = JsonMapper.builder().enable(DeserializationFeature.FAIL_ON_UNKNOWN_PROPERTIES)
            .enable(MapperFeature.ACCEPT_CASE_INSENSITIVE_ENUMS).build();

    /** @param fields that take a choice of the list, by the code of their program */
    public record ChoiceList(ChoiceListKind kind, Map<String, List<String>> fields) {}

    public ChoiceListDeclarations {
        var seen = new HashSet<String>();
        lists.forEach((code, list) -> {
            must(list != null && list.kind() != null, code + " needs a kind");
            must(list.fields() != null && !list.fields().isEmpty(), code + " has no field");
            list.fields().forEach((program, fields) -> {
                must(fields != null && !fields.isEmpty(), code + " has no field in " + program);
                fields.forEach(field -> must(seen.add(program + "." + field), program + "." + field + " has two lists"));
            });
        });
    }

    /** The fields of this program that take a choice, each with the code of its list. */
    public Map<String, String> fieldsOf(String program) {
        var found = new LinkedHashMap<String, String>();
        lists.forEach((code, list) -> list.fields().getOrDefault(program, List.of()).forEach(field -> found.put(field, code)));
        return found;
    }

    private static void must(boolean right, String otherwise) {
        if (!right) {
            throw new IllegalStateException("choice list files are wrong: " + otherwise);
        }
    }

    static ChoiceListDeclarations load() {
        try {
            return read(new PathMatchingResourcePatternResolver().getResources(FILES));
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }

    public static ChoiceListDeclarations read(Resource... files) throws IOException {
        var lists = new LinkedHashMap<String, ChoiceList>();
        for (Resource file : files) {
            try (var text = file.getInputStream()) {
                JSON.convertValue(new Yaml(new SafeConstructor(new LoaderOptions())).load(text), Part.class).lists()
                        .forEach((code, list) -> must(!lists.containsKey(code) && lists.put(code, list) == null, code + " is in two files"));
            }
        }
        return new ChoiceListDeclarations(lists);
    }

    /** One file. */
    private record Part(Map<String, ChoiceList> lists) {}
}
