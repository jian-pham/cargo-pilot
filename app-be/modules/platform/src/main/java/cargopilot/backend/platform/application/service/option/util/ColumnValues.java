package cargopilot.backend.platform.application.service.option.util;

import cargopilot.backend.common.error.FieldError;
import cargopilot.backend.platform.application.dto.option.ColumnChoice;
import cargopilot.backend.platform.domain.model.SettingDeclarations.Column;
import cargopilot.backend.platform.domain.model.SettingDeclarations;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import org.springframework.stereotype.Component;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

/** How the columns of a grid can be arranged, by a company or by a user. The product can lose a column, and the rest still counts. */
@Component
public class ColumnValues {
    private static final int NARROWEST = 40;
    private static final int WIDEST = 2000;
    private static final int MOST_COLUMNS = 200;

    private final SettingDeclarations declared;
    private final JsonMapper json;

    ColumnValues(SettingDeclarations declared, JsonMapper json) {
        this.declared = declared;
        this.json = json;
    }

    /**
     * What counts of an arrangement, null when that is nothing.
     *
     * @param field at which it is refused
     * @param wrong gets everything that does not count
     */
    JsonNode read(String field, String place, JsonNode value, List<WrongPart> wrong) {
        if (!value.isArray() || value.size() > MOST_COLUMNS) {
            wrong.add(new WrongPart(field, null, FieldError.INVALID));
            return null;
        }
        var known = known(place);
        var counts = new LinkedHashMap<String, ColumnChoice>();
        for (int i = 0; i < value.size(); i++) {
            var column = value.get(i);
            String at = field + "[" + i + "].";
            String name = column.path("name").asString("");
            if (!known.containsKey(name) || counts.containsKey(name)) {
                wrong.add(new WrongPart(at + "name", name, FieldError.INVALID));
            } else {
                counts.put(name, new ColumnChoice(name, width(at, name, column.path("width"), wrong), hidden(at, name, column.path("hidden"), known.get(name), wrong)));
            }
        }
        return json.valueToTree(counts.values());
    }

    private static Integer width(String at, String name, JsonNode width, List<WrongPart> wrong) {
        if (!isNothing(width) && !(width.isInt() && width.asInt() >= NARROWEST && width.asInt() <= WIDEST)) {
            wrong.add(new WrongPart(at + "width", name, FieldError.INVALID));
            return null;
        }
        return width.isInt() ? width.asInt() : null;
    }

    private static boolean hidden(String at, String name, JsonNode hidden, Column column, List<WrongPart> wrong) {
        boolean hide = hidden.isBoolean() && hidden.asBoolean();
        if (!isNothing(hidden) && !hidden.isBoolean() || hide && column.fixed()) {
            wrong.add(new WrongPart(at + "hidden", name, FieldError.INVALID));
            return false;
        }
        return hide;
    }

    private static boolean isNothing(JsonNode value) {
        return value.isMissingNode() || value.isNull();
    }

    /** What to store of the arrangement of a user, which is refused at {@code field}. */
    public JsonNode accepted(String field, String place, List<ColumnChoice> columns) {
        var wrong = new ArrayList<WrongPart>();
        var counts = read(field, place, json.valueToTree(columns), wrong);
        WrongPart.refuse(wrong);
        return counts;
    }

    /** Every column of the product: as it was arranged, and a new one at the end. @param arranged null when nobody did */
    public List<ColumnChoice> all(String place, JsonNode arranged) {
        var rest = new LinkedHashSet<>(known(place).keySet());
        var answer = new ArrayList<ColumnChoice>();
        var counts = arranged == null ? null : read(SettingDeclarations.COLUMNS, place, arranged, new ArrayList<>());
        if (counts != null) {
            answer.addAll(List.of(json.treeToValue(counts, ColumnChoice[].class)));
        }
        answer.forEach(column -> rest.remove(column.name()));
        rest.forEach(name -> answer.add(new ColumnChoice(name, null, false)));
        return answer;
    }

    private Map<String, Column> known(String place) {
        return declared.places().get(place).columns();
    }
}
