package dev.cargopilot.platform.application.service.option;

import dev.cargopilot.common.error.FieldError;
import dev.cargopilot.common.error.Problem;
import dev.cargopilot.common.i18n.Languages;
import dev.cargopilot.common.i18n.SupportedLanguage;
import dev.cargopilot.common.mapping.TextCleaner;
import dev.cargopilot.platform.application.dto.option.ColumnChoice;
import dev.cargopilot.platform.application.dto.option.OptionFile.Entry;
import dev.cargopilot.platform.domain.model.SettingDeclarations;
import dev.cargopilot.platform.domain.model.SettingDeclarations.Column;
import dev.cargopilot.platform.domain.model.SettingDeclarations.Setting;
import dev.cargopilot.platform.domain.model.SettingType;
import dev.cargopilot.platform.domain.model.SettingValue;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.regex.Pattern;
import org.springframework.stereotype.Component;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;
import tools.jackson.databind.node.ObjectNode;

/**
 * What can be a value of an option. Read once and used twice: what comes from outside is refused when anything in it is wrong, and of what
 * is stored the rest still counts, because the product can lose a column and the configuration a language.
 */
@Component
class OptionValues {
    private static final String VALUE = "value";
    private static final int NARROWEST = 40;
    private static final int WIDEST = 2000;
    private static final int MOST_COLUMNS = 200;
    /** The others mean something in the messages of the frontend. */
    private static final Pattern NAME = Pattern.compile("[^{}<>]{1," + SettingDeclarations.LONGEST_NAME + "}");

    /**
     * @param field where it is refused, such as value[1].width
     * @param part of the value that does not count, such as the column fax. Null for all of it
     */
    record Wrong(String field, String part, String code) {}

    /** @param counts what is left without everything wrong, null when that is nothing */
    record Read(Entry counts, List<Wrong> wrong) {}

    private final SettingDeclarations declared;
    private final Languages languages;
    private final JsonMapper json;

    OptionValues(SettingDeclarations declared, Languages languages, JsonMapper json) {
        this.declared = declared;
        this.languages = languages;
        this.json = json;
    }

    Read read(String place, Setting setting, JsonNode value, boolean locked) {
        var wrong = new ArrayList<Wrong>();
        JsonNode counts = switch (setting.type()) {
            case COLUMNS -> columns(VALUE, place, value, wrong);
            case LABEL -> names(value, wrong);
            default -> {
                if (setting.allows(value)) {
                    yield value;
                }
                wrong.add(new Wrong(VALUE, null, FieldError.INVALID));
                yield null;
            }
        };
        boolean lockable = setting.type() == SettingType.COLUMNS;
        if (locked && !lockable) {
            wrong.add(new Wrong("locked", "locked", FieldError.INVALID));
        }
        return new Read(counts == null ? null : new Entry(counts, locked && lockable), wrong);
    }

    /** What to store of a value that was sent. */
    Entry accepted(String place, Setting setting, JsonNode value, boolean locked) {
        var read = read(place, setting, value, locked);
        refuse(read.wrong());
        return read.counts();
    }

    /** The same for the arrangement of a user, which is refused at {@code field}. */
    JsonNode acceptedColumns(String field, String place, List<ColumnChoice> columns) {
        var wrong = new ArrayList<Wrong>();
        var counts = columns(field, place, json.valueToTree(columns), wrong);
        refuse(wrong);
        return counts;
    }

    private static void refuse(List<Wrong> wrong) {
        if (!wrong.isEmpty()) {
            throw Problem.fields(wrong.stream().map(one -> FieldError.of(one.field(), one.code())).toList());
        }
    }

    /** Whether that changed anything. PostgreSQL writes jsonb its own way, so the texts of equal values differ, and the history would have both. */
    boolean write(Setting setting, Entry wanted, SettingValue to) {
        var had = to.getValue() == null ? null : json.readTree(to.getValue());
        var then = withUnseenNames(setting, wanted.value(), had);
        boolean same = then.equals(had);
        if (!same) {
            to.setValue(then.toString());
        }
        boolean changed = !same || wanted.locked() != to.isLocked();
        to.setLocked(wanted.locked());
        return changed;
    }

    /** Those in a language that was taken off the list. Nobody sees them, so whoever saves cannot mean to delete them. */
    private JsonNode withUnseenNames(Setting setting, JsonNode value, JsonNode had) {
        if (setting.type() != SettingType.LABEL || had == null || !had.isObject()) {
            return value;
        }
        var all = ((ObjectNode) value).deepCopy();
        had.properties().stream().filter(name -> !languages.supports(name.getKey())).forEach(name -> all.set(name.getKey(), name.getValue()));
        return all;
    }

    /** Every column of the product: as it was arranged, and a new one at the end. @param arranged null when nobody did */
    List<ColumnChoice> allColumns(String place, JsonNode arranged) {
        var rest = new LinkedHashSet<>(known(place).keySet());
        var answer = new ArrayList<ColumnChoice>();
        var counts = arranged == null ? null : columns(VALUE, place, arranged, new ArrayList<>());
        if (counts != null) {
            answer.addAll(List.of(json.treeToValue(counts, ColumnChoice[].class)));
        }
        answer.forEach(column -> rest.remove(column.name()));
        rest.forEach(name -> answer.add(new ColumnChoice(name, null, false)));
        return answer;
    }

    static boolean isName(JsonNode text) {
        return text.isString() && NAME.matcher(text.asString()).matches();
    }

    private Map<String, Column> known(String place) {
        return declared.places().get(place).columns();
    }

    private JsonNode columns(String field, String place, JsonNode value, List<Wrong> wrong) {
        if (!value.isArray() || value.size() > MOST_COLUMNS) {
            wrong.add(new Wrong(field, null, FieldError.INVALID));
            return null;
        }
        var known = known(place);
        var counts = new LinkedHashMap<String, ColumnChoice>();
        for (int i = 0; i < value.size(); i++) {
            var column = value.get(i);
            String at = field + "[" + i + "].";
            String name = column.path("name").asString("");
            if (!known.containsKey(name) || counts.containsKey(name)) {
                wrong.add(new Wrong(at + "name", name, FieldError.INVALID));
                continue;
            }
            var width = column.path("width");
            boolean widthRight = isNothing(width) || width.isInt() && width.asInt() >= NARROWEST && width.asInt() <= WIDEST;
            if (!widthRight) {
                wrong.add(new Wrong(at + "width", name, FieldError.INVALID));
            }
            var hidden = column.path("hidden");
            boolean hide = hidden.isBoolean() && hidden.asBoolean();
            boolean hiddenRight = (isNothing(hidden) || hidden.isBoolean()) && !(hide && known.get(name).fixed());
            if (!hiddenRight) {
                wrong.add(new Wrong(at + "hidden", name, FieldError.INVALID));
            }
            counts.put(name, new ColumnChoice(name, widthRight && width.isInt() ? width.asInt() : null, hide && hiddenRight));
        }
        return json.valueToTree(counts.values());
    }

    private static boolean isNothing(JsonNode value) {
        return value.isMissingNode() || value.isNull();
    }

    private JsonNode names(JsonNode value, List<Wrong> wrong) {
        var counts = json.createObjectNode();
        value.properties().forEach(entry -> {
            String text = entry.getValue().isString() ? TextCleaner.clean(entry.getValue().asString()) : null;
            var clean = json.getNodeFactory().stringNode(text == null ? "" : text);
            if (!languages.supports(entry.getKey())) {
                wrong.add(new Wrong(VALUE, entry.getKey(), SupportedLanguage.class.getSimpleName()));
            } else if (!isName(clean)) {
                wrong.add(new Wrong(VALUE, entry.getKey(), FieldError.INVALID));
            } else {
                counts.set(entry.getKey(), clean);
            }
        });
        if (counts.isEmpty()) {
            // A name in no language is no name. When each language was refused already, that says enough.
            if (wrong.isEmpty()) {
                wrong.add(new Wrong(VALUE, null, FieldError.INVALID));
            }
            return null;
        }
        return counts;
    }
}
