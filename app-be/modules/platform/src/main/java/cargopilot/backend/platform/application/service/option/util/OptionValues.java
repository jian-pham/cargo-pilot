package cargopilot.backend.platform.application.service.option.util;

import cargopilot.backend.common.error.FieldError;
import cargopilot.backend.common.i18n.Languages;
import cargopilot.backend.common.i18n.SupportedLanguage;
import cargopilot.backend.common.mapping.TextCleaner;
import cargopilot.backend.platform.application.dto.option.OptionFile.Entry;
import cargopilot.backend.platform.domain.model.Setting;
import cargopilot.backend.platform.domain.model.SettingDeclarations;
import cargopilot.backend.platform.domain.model.SettingType;
import cargopilot.backend.platform.domain.model.SettingValue;
import java.util.ArrayList;
import java.util.List;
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
public class OptionValues {
    private static final String VALUE = "value";
    /** The others mean something in the messages of the frontend. */
    private static final Pattern NAME = Pattern.compile("[^{}<>]{1," + SettingDeclarations.LONGEST_NAME + "}");

    /** @param counts what is left without everything wrong, null when that is nothing */
    public record Read(Entry counts, List<WrongPart> wrong) {}

    private final ColumnValues columns;
    private final Languages languages;
    private final JsonMapper json;

    OptionValues(ColumnValues columns, Languages languages, JsonMapper json) {
        this.columns = columns;
        this.languages = languages;
        this.json = json;
    }

    public Read read(String place, Setting setting, JsonNode value, boolean locked) {
        var wrong = new ArrayList<WrongPart>();
        JsonNode counts = switch (setting.type()) {
            case COLUMNS -> columns.read(VALUE, place, value, wrong);
            case LABEL -> names(value, wrong);
            default -> {
                if (setting.allows(value)) {
                    yield value;
                }
                wrong.add(new WrongPart(VALUE, null, FieldError.INVALID));
                yield null;
            }
        };
        boolean lockable = setting.type() == SettingType.COLUMNS;
        if (locked && !lockable) {
            wrong.add(new WrongPart("locked", "locked", FieldError.INVALID));
        }
        return new Read(counts == null ? null : new Entry(counts, locked && lockable), wrong);
    }

    /** What to store of a value that was sent. */
    public Entry accepted(String place, Setting setting, JsonNode value, boolean locked) {
        var read = read(place, setting, value, locked);
        WrongPart.refuse(read.wrong());
        return read.counts();
    }

    /** Whether that changed anything. PostgreSQL writes jsonb its own way, so the texts of equal values differ, and the history would have both. */
    public boolean write(Setting setting, Entry wanted, SettingValue to) {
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

    static boolean isName(JsonNode text) {
        return text.isString() && NAME.matcher(text.asString()).matches();
    }

    private JsonNode names(JsonNode value, List<WrongPart> wrong) {
        var counts = json.createObjectNode();
        value.properties().forEach(entry -> {
            String text = entry.getValue().isString() ? TextCleaner.clean(entry.getValue().asString()) : null;
            var clean = json.getNodeFactory().stringNode(text == null ? "" : text);
            if (!languages.supports(entry.getKey())) {
                wrong.add(new WrongPart(VALUE, entry.getKey(), SupportedLanguage.class.getSimpleName()));
            } else if (!isName(clean)) {
                wrong.add(new WrongPart(VALUE, entry.getKey(), FieldError.INVALID));
            } else {
                counts.set(entry.getKey(), clean);
            }
        });
        if (counts.isEmpty()) {
            // A name in no language is no name. When each language was refused already, that says enough.
            if (wrong.isEmpty()) {
                wrong.add(new WrongPart(VALUE, null, FieldError.INVALID));
            }
            return null;
        }
        return counts;
    }
}
