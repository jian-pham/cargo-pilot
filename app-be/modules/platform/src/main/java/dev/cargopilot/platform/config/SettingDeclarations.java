package dev.cargopilot.platform.config;

import com.fasterxml.jackson.annotation.JsonProperty;
import dev.cargopilot.common.i18n.Countries;
import dev.cargopilot.common.time.TimeZones;
import dev.cargopilot.platform.constant.FieldUse;
import dev.cargopilot.platform.constant.SettingType;
import java.io.IOException;
import java.io.UncheckedIOException;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import org.springframework.core.io.Resource;
import org.springframework.core.io.support.PathMatchingResourcePatternResolver;
import org.yaml.snakeyaml.LoaderOptions;
import org.yaml.snakeyaml.Yaml;
import org.yaml.snakeyaml.constructor.SafeConstructor;
import tools.jackson.databind.DeserializationFeature;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;
import tools.jackson.databind.node.StringNode;

/**
 * Everything that can be set, as the modules declare it in settings/{module}.yml. A mistake in a file stops the start.
 *
 * @param blocks settings about one subject, by the name of the block. Screens and popups share them
 * @param places by the code of the screen
 * @param popups by the name of the popup, wherever it opens
 */
public record SettingDeclarations(Map<String, Map<String, Setting>> blocks, Map<String, Place> places, Map<String, Place> popups) {
    private static final String FILES = "classpath*:settings/*.yml";
    /** Before the name of a field, in the name of a setting: field.taxId.use, field.country.initial. */
    public static final String FIELD = "field.";
    /** The arrangement of the grid of a screen, as the name of a setting. */
    public static final String COLUMNS = "columns";
    /** Before the name of a field or column, in the name of a setting: label.taxId. */
    public static final String LABEL = "label.";
    public static final int LONGEST_NAME = 60;
    private static final String OFFERED = ".initial";
    private static final JsonNode NOTHING = StringNode.valueOf("");
    private static final JsonMapper JSON = JsonMapper.builder().enable(DeserializationFeature.FAIL_ON_UNKNOWN_PROPERTIES).build();

    /**
     * @param uses the blocks it follows
     * @param values its own settings, which no other place has
     * @param columns of its grid, in the order of the product
     * @param popups that can be opened from it
     * @param fields of its form
     */
    public record Place(List<String> uses, Map<String, Setting> values, Map<String, Column> columns, List<String> popups, Map<String, FormField> fields) {
        public Place {
            uses = uses == null ? List.of() : uses;
            values = values == null ? Map.of() : values;
            columns = columns == null ? Map.of() : columns;
            popups = popups == null ? List.of() : popups;
            fields = fields == null ? Map.of() : fields;
        }

        /** What only this place has: its values, and what can be set of each field. */
        public Map<String, Setting> own() {
            var own = new LinkedHashMap<>(values);
            fields.forEach((name, field) -> {
                if (field.optional()) {
                    own.put(FieldUse.settingOf(name), FieldUse.SETTING);
                }
                if (field.offers() != null) {
                    own.put(FIELD + name + OFFERED, new Setting(field.offers(), NOTHING, null, null, null, false));
                }
            });
            return own;
        }

        /** The fields and columns that a company can rename. One name counts for a field and its column. */
        public Set<String> named() {
            var names = new LinkedHashSet<>(columns.keySet());
            names.addAll(fields.keySet());
            return names;
        }

        /** All that a company can set here. The arrangement and the names are no values of the screen, so {@link #own} does not have them. */
        public Map<String, Setting> settable() {
            var settable = new LinkedHashMap<>(own());
            if (!columns.isEmpty()) {
                settable.put(COLUMNS, new Setting(SettingType.COLUMNS, null, null, null, null, true));
            }
            named().forEach(name -> settable.put(LABEL + name, new Setting(SettingType.LABEL, null, null, null, LONGEST_NAME, false)));
            return settable;
        }
    }

    /**
     * @param optional the product does not require it, so a company may require or hide it
     * @param offers the kind of value that a company can offer first in a new record
     */
    public record FormField(boolean optional, SettingType offers) {}

    /** @param fixed it cannot be hidden */
    public record Column(boolean fixed) {}

    /**
     * @param initial the value of the product
     * @param choices for a CHOICE
     * @param min for a NUMBER
     * @param max for a NUMBER, and the longest TEXT or LABEL
     * @param taste a user may have a value of their own
     */
    public record Setting(SettingType type, @JsonProperty("default") JsonNode initial, List<JsonNode> choices, Integer min, Integer max, boolean taste) {
        /** Whether this can be a value of the setting. Columns and names have parts that can be wrong alone, so OptionValues reads them. */
        public boolean allows(JsonNode value) {
            return switch (type) {
                case BOOLEAN -> value.isBoolean();
                case COUNTRY -> value.isString() && (value.asString().isEmpty() || Countries.exists(value.asString()));
                case TIME_ZONE -> value.isString() && (value.asString().isEmpty() || TimeZones.find(value.asString()).isPresent());
                case CHOICE -> choices.contains(value);
                case TEXT -> value.isString() && (max == null || value.asString().length() <= max);
                case NUMBER -> value.isNumber() && (min == null || value.asDouble() >= min) && (max == null || value.asDouble() <= max);
                case COLUMNS, LABEL -> false;
            };
        }
    }

    public SettingDeclarations {
        blocks = blocks == null ? Map.of() : blocks;
        places = places == null ? Map.of() : places;
        popups = popups == null ? Map.of() : popups;
        blocks.forEach((name, settings) -> settings.forEach((setting, declared) -> check(name + "." + setting, declared)));
        var all = new LinkedHashMap<>(places);
        all.putAll(popups);
        for (var place : all.entrySet()) {
            place.getValue().values().forEach((setting, declared) -> check(place.getKey() + "." + setting, declared));
            place.getValue().fields().forEach((field, declared) ->
                    must(declared != null && (declared.optional() || declared.offers() != null), place.getKey() + " has a field with nothing to set: " + field));
            for (String block : place.getValue().uses()) {
                must(blocks.containsKey(block), place.getKey() + " uses an unknown block: " + block);
            }
            for (String popup : place.getValue().popups()) {
                must(popups.containsKey(popup), place.getKey() + " opens an unknown popup: " + popup);
            }
        }
        // One name is one setting. A popup follows its screen by name, so two of them would be mixed up.
        var seen = new ArrayList<String>();
        blocks.values().forEach(block -> seen.addAll(block.keySet()));
        all.values().forEach(place -> seen.addAll(place.values().keySet()));
        must(seen.size() == seen.stream().distinct().count(), "a setting is declared twice, put it in a block: " + seen);
    }

    private static void check(String name, Setting setting) {
        must(setting != null && setting.type() != null && setting.initial() != null, name + " needs a type and a default");
        must((setting.type() == SettingType.CHOICE) == (setting.choices() != null), name + " needs choices when it is a choice, and only then");
        must(setting.allows(setting.initial()), name + " does not allow its own default");
    }

    private static void must(boolean right, String otherwise) {
        if (!right) {
            throw new IllegalStateException("settings files are wrong: " + otherwise);
        }
    }

    static SettingDeclarations load() {
        try {
            return read(new PathMatchingResourcePatternResolver().getResources(FILES));
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }

    public static SettingDeclarations read(Resource... files) throws IOException {
        var blocks = new LinkedHashMap<String, Map<String, Setting>>();
        var places = new LinkedHashMap<String, Place>();
        var popups = new LinkedHashMap<String, Place>();
        for (Resource file : files) {
            try (var text = file.getInputStream()) {
                var part = JSON.convertValue(new Yaml(new SafeConstructor(new LoaderOptions())).load(text), Part.class);
                add(blocks, part.blocks());
                add(places, part.places());
                add(popups, part.popups());
            }
        }
        return new SettingDeclarations(blocks, places, popups);
    }

    private static <T> void add(Map<String, T> all, Map<String, T> some) {
        if (some != null) {
            some.forEach((name, value) -> must(all.put(name, value) == null, name + " is in two files"));
        }
    }

    /** One file. Only all of them together can be checked, because a screen may use the block of another module. */
    private record Part(Map<String, Map<String, Setting>> blocks, Map<String, Place> places, Map<String, Place> popups) {}
}
