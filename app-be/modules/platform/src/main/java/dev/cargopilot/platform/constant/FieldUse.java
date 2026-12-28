package dev.cargopilot.platform.constant;

import dev.cargopilot.platform.config.SettingDeclarations;
import dev.cargopilot.platform.config.SettingDeclarations.Setting;
import java.util.Arrays;
import java.util.List;
import java.util.Locale;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.node.StringNode;

/** What a company wants of a field that the product does not require. One value, so that none can be required and hidden. */
public enum FieldUse {
    OPTIONAL,
    REQUIRED,
    HIDDEN;

    public static final Setting SETTING = new Setting(SettingType.CHOICE, OPTIONAL.value(), choices(), null, null, false);

    /** The setting that holds it, such as field.taxId.use. */
    public static String settingOf(String field) {
        return SettingDeclarations.FIELD + field + ".use";
    }

    public boolean is(JsonNode value) {
        return value().equals(value);
    }

    private JsonNode value() {
        return StringNode.valueOf(name().toLowerCase(Locale.ROOT));
    }

    private static List<JsonNode> choices() {
        return Arrays.stream(values()).map(FieldUse::value).toList();
    }
}
