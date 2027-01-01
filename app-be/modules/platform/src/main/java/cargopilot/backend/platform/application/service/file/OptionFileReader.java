package cargopilot.backend.platform.application.service.file;

import cargopilot.backend.common.error.FieldError;
import cargopilot.backend.common.error.Problem;
import cargopilot.backend.platform.application.dto.option.OptionFile;
import cargopilot.backend.platform.application.service.option.util.OptionKey;
import cargopilot.backend.platform.application.service.option.util.OptionPlaces;
import cargopilot.backend.platform.application.service.option.util.OptionValues;
import cargopilot.backend.platform.domain.error.PlatformError;
import java.util.TreeMap;
import java.util.TreeSet;
import org.springframework.stereotype.Component;

/** Finds out what an option file means for a company today. */
@Component
class OptionFileReader {
    private final OptionPlaces places;
    private final OptionValues optionValues;

    OptionFileReader(OptionPlaces places, OptionValues optionValues) {
        this.places = places;
        this.optionValues = optionValues;
    }

    /** A file comes from outside, so everything in it must be right. */
    WantedOptions accepted(OptionFile file, String tenant) {
        if (file.format() != OptionFile.FORMAT) {
            throw Problem.field("format", FieldError.INVALID);
        }
        if (!file.tenant().equals(tenant)) {
            throw Problem.of(PlatformError.FILE_OF_ANOTHER_COMPANY, "the file belongs to " + file.tenant(), file.tenant());
        }
        var wanted = readable(file, tenant);
        if (!wanted.wrong().isEmpty()) {
            throw Problem.fields(wanted.wrong().values().stream().distinct().map(key -> FieldError.of("sections." + key.place() + "." + key.name(), FieldError.INVALID)).toList());
        }
        return wanted;
    }

    /** Of a backup the rest still counts when something in it does not any more. */
    WantedOptions readable(OptionFile file, String tenant) {
        var wanted = new WantedOptions(new TreeMap<>(), new TreeSet<>(), new TreeMap<>());
        file.sections().forEach((place, options) -> options.forEach((name, entry) -> {
            var key = new OptionKey(place, name);
            var read = places.find(place, name, tenant).map(setting -> optionValues.read(place, setting, entry.value(), entry.locked())).orElse(null);
            if (read == null || read.counts() == null) {
                wanted.leftOut().add(key);
                wanted.wrong().put(key.toString(), key);
            } else {
                wanted.values().put(key, read.counts());
                read.wrong().forEach(wrong -> wanted.wrong().put(key + ": " + wrong.part(), key));
            }
        }));
        return wanted;
    }
}
