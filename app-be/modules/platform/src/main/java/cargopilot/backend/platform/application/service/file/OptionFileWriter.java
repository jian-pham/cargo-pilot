package cargopilot.backend.platform.application.service.file;

import cargopilot.backend.platform.application.dto.option.OptionFile.Entry;
import cargopilot.backend.platform.application.dto.option.OptionFile;
import cargopilot.backend.platform.application.port.out.OptionVersionStore;
import cargopilot.backend.platform.application.port.out.SettingValueStore;
import cargopilot.backend.platform.application.service.option.util.OptionKey;
import cargopilot.backend.platform.application.service.option.util.OptionPlaces;
import cargopilot.backend.platform.application.service.option.util.OptionValues;
import cargopilot.backend.platform.domain.model.SettingValue;
import java.time.temporal.ChronoUnit;
import java.util.Map;
import java.util.TreeMap;
import org.springframework.stereotype.Component;
import tools.jackson.databind.json.JsonMapper;

/** Puts what a company stored into the shape of an option file. */
@Component
class OptionFileWriter {
    private final SettingValueStore values;
    private final OptionVersionStore versions;
    private final OptionPlaces places;
    private final OptionValues optionValues;
    private final JsonMapper json;

    OptionFileWriter(SettingValueStore values, OptionVersionStore versions, OptionPlaces places, OptionValues optionValues, JsonMapper json) {
        this.values = values;
        this.versions = versions;
        this.places = places;
        this.optionValues = optionValues;
        this.json = json;
    }

    /** The values that count today. Those of screens outside the package are not among them, so nothing here touches them. */
    Map<OptionKey, Entry> now(String tenant) {
        var now = new TreeMap<OptionKey, Entry>();
        for (SettingValue value : values.findByLoginIdIsNull()) {
            places.find(value.getPlace(), value.getName(), tenant)
                    .map(setting -> optionValues.read(value.getPlace(), setting, json.readTree(value.getValue()), value.isLocked()).counts())
                    .ifPresent(entry -> now.put(new OptionKey(value.getPlace(), value.getName()), entry));
        }
        return now;
    }

    /** Also what the package does not have at the moment. */
    Map<OptionKey, Entry> everything() {
        var stored = new TreeMap<OptionKey, Entry>();
        values.findByLoginIdIsNull().stream().filter(value -> places.find(value.getPlace(), value.getName()).isPresent())
                .forEach(value -> stored.put(new OptionKey(value.getPlace(), value.getName()), new Entry(json.readTree(value.getValue()), value.isLocked())));
        return stored;
    }

    OptionFile file(String tenant, Map<OptionKey, Entry> options) {
        var version = versions.current();
        boolean changed = version.getNumber() > 0;
        return new OptionFile(OptionFile.FORMAT, tenant, version.getNumber(), changed ? version.getUpdatedBy() : null,
                changed ? version.getUpdatedAt().truncatedTo(ChronoUnit.SECONDS).toString() : null, sections(options));
    }

    static Map<String, Map<String, Entry>> sections(Map<OptionKey, Entry> options) {
        var sections = new TreeMap<String, Map<String, Entry>>();
        options.forEach((key, entry) -> sections.computeIfAbsent(key.place(), place -> new TreeMap<>()).put(key.name(), entry));
        return sections;
    }
}
