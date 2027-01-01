package cargopilot.backend.platform.application.service.option.util;

import cargopilot.backend.platform.domain.model.Setting;
import cargopilot.backend.platform.domain.model.SettingDeclarations;
import cargopilot.backend.platform.domain.model.SettingValue;
import java.util.ArrayList;
import java.util.Collection;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

/**
 * Decides between the levels, here and nowhere else: the place nearest to the user's work wins, and at one place the user goes
 * before the company.
 */
public record SettingResolver(SettingDeclarations declared, List<Stored> stored) {
    public static final String GENERAL = "GENERAL";
    public static final String BLOCK = "block:";
    private static final Logger log = LoggerFactory.getLogger(SettingResolver.class);

    /** @param own of the user, not of the company */
    public record Stored(String place, String name, boolean own, JsonNode value, boolean locked) {
        public static List<Stored> of(Collection<SettingValue> values, JsonMapper json) {
            return values.stream().map(value -> new Stored(value.getPlace(), value.getName(), value.getLoginId() != null, json.readTree(value.getValue()), value.isLocked())).toList();
        }
    }

    /** Every place whose values count on a screen. */
    public static List<String> placesOf(SettingDeclarations declared, String screen) {
        var places = new ArrayList<>(List.of(screen, GENERAL));
        var place = declared.places().get(screen);
        place.uses().forEach(block -> places.add(blockPlace(block)));
        for (String popup : place.popups()) {
            places.add(popupPlace(popup));
            places.add(screen + "/" + popupPlace(popup));
            declared.popups().get(popup).uses().forEach(block -> places.add(blockPlace(block)));
        }
        return places.stream().distinct().toList();
    }

    public Map<String, JsonNode> ofScreen(String screen) {
        var values = values(List.of(screen), List.of(declared.places().get(screen)));
        declared.places().get(screen).own().forEach((name, setting) -> values.computeIfAbsent(name, key -> value(key, setting, List.of(screen))));
        return values;
    }

    /** What the popup does not have itself it takes from the screen that opened it. Not the fields: a form in it is another one. */
    public Map<String, JsonNode> ofPopup(String screen, String popup) {
        return values(List.of(screen + "/" + popupPlace(popup), popupPlace(popup), screen),
                List.of(declared.popups().get(popup), declared.places().get(screen)));
    }

    private Map<String, JsonNode> values(List<String> nearest, List<SettingDeclarations.Place> declaring) {
        var answer = new LinkedHashMap<String, JsonNode>();
        for (var place : declaring) {
            for (String block : place.uses()) {
                var chain = new ArrayList<>(nearest);
                chain.add(blockPlace(block));
                chain.add(GENERAL);
                declared.blocks().get(block).forEach((name, setting) -> answer.computeIfAbsent(name, key -> value(key, setting, chain)));
            }
            place.values().forEach((name, setting) -> answer.computeIfAbsent(name, key -> value(key, setting, nearest)));
        }
        return answer;
    }

    private JsonNode value(String name, Setting setting, List<String> chain) {
        boolean locked = !setting.taste() || stored.stream().anyMatch(one -> one.locked() && one.name().equals(name) && chain.contains(one.place()));
        for (String place : chain) {
            for (boolean own : locked ? new boolean[] {false} : new boolean[] {true, false}) {
                var found = find(place, name, own);
                if (found.isPresent() && setting.allows(found.get().value())) {
                    return found.get().value();
                }
                // The product changed since it was saved. The next level counts, as if it were not there.
                found.ifPresent(one -> log.warn("The value of {} at {} is not allowed any more and is ignored", name, place));
            }
        }
        return setting.initial();
    }

    public boolean columnsLocked(String screen) {
        return arranged(screen, false).filter(Stored::locked).isPresent();
    }

    /** The arrangement of the grid that counts, if anybody made one. */
    public Optional<Stored> columns(String screen) {
        return (columnsLocked(screen) ? Optional.<Stored>empty() : arranged(screen, true)).or(() -> arranged(screen, false));
    }

    /** Something else than a list has no effect, neither has its lock. */
    private Optional<Stored> arranged(String screen, boolean own) {
        return find(screen, SettingDeclarations.COLUMNS, own).filter(one -> one.value().isArray());
    }

    /** What the company calls the fields and columns of a screen in this language. Only those that it renamed. */
    public Map<String, String> labels(String screen, Locale locale) {
        var labels = new LinkedHashMap<String, String>();
        declared.places().get(screen).named().forEach(field -> find(screen, SettingDeclarations.LABEL + field, false)
                .map(label -> label.value().path(locale.getLanguage())).filter(OptionValues::isName)
                .ifPresent(name -> labels.put(field, name.asString())));
        return labels;
    }

    private Optional<Stored> find(String place, String name, boolean own) {
        return stored.stream().filter(one -> one.own() == own && one.place().equals(place) && one.name().equals(name)).findFirst();
    }

    static String blockPlace(String block) {
        return BLOCK + block;
    }

    private static String popupPlace(String popup) {
        return "popup:" + popup;
    }
}
