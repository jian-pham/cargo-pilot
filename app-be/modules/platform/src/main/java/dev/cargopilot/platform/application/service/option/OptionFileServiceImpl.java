package dev.cargopilot.platform.application.service.option;

import dev.cargopilot.common.error.FieldError;
import dev.cargopilot.common.error.Problem;
import dev.cargopilot.common.security.PackageCheck;
import dev.cargopilot.common.time.UserTime;
import dev.cargopilot.common.web.RequestContext;
import dev.cargopilot.platform.application.dto.option.BackupDetailResponse;
import dev.cargopilot.platform.application.dto.option.BackupResponse;
import dev.cargopilot.platform.application.dto.option.OptionDifference;
import dev.cargopilot.platform.application.dto.option.OptionDifferences;
import dev.cargopilot.platform.application.dto.option.OptionFile;
import dev.cargopilot.platform.application.dto.option.OptionFile.Entry;
import dev.cargopilot.platform.application.port.in.OptionFileService;
import dev.cargopilot.platform.application.port.out.OptionBackupStore;
import dev.cargopilot.platform.application.port.out.OptionVersionStore;
import dev.cargopilot.platform.application.port.out.SettingValueStore;
import dev.cargopilot.platform.application.service.option.SettingResolver.Stored;
import dev.cargopilot.platform.domain.error.PlatformError;
import dev.cargopilot.platform.domain.model.OptionBackup;
import dev.cargopilot.platform.domain.model.SettingDeclarations;
import dev.cargopilot.platform.domain.model.SettingType;
import dev.cargopilot.platform.domain.model.SettingValue;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.TreeMap;
import java.util.TreeSet;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

/** What only reads sees one moment: the values and their version belong together, whoever saves meanwhile. */
@Service
@Transactional(readOnly = true, isolation = Isolation.REPEATABLE_READ)
class OptionFileServiceImpl implements OptionFileService {
    private record Key(String place, String name) implements Comparable<Key> {
        @Override
        public int compareTo(Key other) {
            int places = place.compareTo(other.place);
            return places == 0 ? name.compareTo(other.name) : places;
        }

        @Override
        public String toString() {
            return place + " " + name;
        }
    }

    /**
     * What a file says that counts here, and what does not.
     *
     * @param leftOut options of which nothing counts, so they stay as they are
     * @param wrong by its name, also a part of an option such as "MDM_CMP_PTN columns: fax", the option that has it
     */
    private record Wanted(Map<Key, Entry> values, Set<Key> leftOut, Map<String, Key> wrong) {}

    private final SettingDeclarations declared;
    private final OptionPlaces places;
    private final OptionValues optionValues;
    private final SettingValueStore values;
    private final OptionVersionStore versions;
    private final OptionBackupStore backups;
    private final PackageCheck packages;
    private final JsonMapper json;

    OptionFileServiceImpl(SettingDeclarations declared, OptionPlaces places, OptionValues optionValues, SettingValueStore values,
            OptionVersionStore versions, OptionBackupStore backups, PackageCheck packages, JsonMapper json) {
        this.declared = declared;
        this.places = places;
        this.optionValues = optionValues;
        this.values = values;
        this.versions = versions;
        this.backups = backups;
        this.packages = packages;
        this.json = json;
    }

    @Override
    public OptionFile export(RequestContext caller) {
        return file(caller.tenant(), now(caller));
    }

    /** For a backup, also what the package does not have at the moment: missing would mean that it was never set. */
    OptionFile everything(String tenant) {
        var stored = new TreeMap<Key, Entry>();
        values.findByLoginIdIsNull().stream().filter(value -> places.find(value.getPlace(), value.getName()).isPresent())
                .forEach(value -> stored.put(new Key(value.getPlace(), value.getName()), new Entry(json.readTree(value.getValue()), value.isLocked())));
        return file(tenant, stored);
    }

    private OptionFile file(String tenant, Map<Key, Entry> options) {
        var version = versions.current();
        boolean changed = version.getNumber() > 0;
        return new OptionFile(OptionFile.FORMAT, tenant, version.getNumber(), changed ? version.getUpdatedBy() : null,
                changed ? version.getUpdatedAt().truncatedTo(ChronoUnit.SECONDS).toString() : null, sections(options));
    }

    private static Map<String, Map<String, Entry>> sections(Map<Key, Entry> options) {
        var sections = new TreeMap<String, Map<String, Entry>>();
        options.forEach((key, entry) -> sections.computeIfAbsent(key.place(), place -> new TreeMap<>()).put(key.name(), entry));
        return sections;
    }

    @Override
    public OptionDifferences compare(OptionFile file, RequestContext caller) {
        return answer(accepted(file, caller), caller);
    }

    @Override
    @Transactional
    public void load(OptionFile file, int version, RequestContext caller) {
        packages.requireSaving(caller.tenant());
        apply(accepted(file, caller), version, caller);
    }

    @Override
    public List<BackupResponse> backups(RequestContext caller) {
        return backups.findAllByOrderByCreatedAtDescIdDesc().stream().map(backup -> toResponse(backup, read(backup), caller)).toList();
    }

    @Override
    public BackupDetailResponse backup(long id, RequestContext caller) {
        var backup = existing(id);
        var file = read(backup);
        var wanted = wanted(file, caller);
        return new BackupDetailResponse(toResponse(backup, file, caller),
                new OptionFile(file.format(), file.tenant(), file.version(), file.savedBy(), file.savedAt(), sections(wanted.values())), answer(wanted, caller));
    }

    @Override
    @Transactional
    public void restore(long id, int version, RequestContext caller) {
        packages.requireSaving(caller.tenant());
        apply(wanted(read(existing(id)), caller), version, caller);
    }

    private OptionBackup existing(long id) {
        return backups.findById(id).orElseThrow(() -> Problem.notFound("backup", id));
    }

    private OptionFile read(OptionBackup backup) {
        return json.readValue(backup.getContent(), OptionFile.class);
    }

    private static BackupResponse toResponse(OptionBackup backup, OptionFile file, RequestContext caller) {
        return new BackupResponse(backup.getId(), backup.getKind(), backup.getPeriod(), UserTime.of(backup.getCreatedAt(), caller.zone()), file.version());
    }

    /** A file comes from outside, so everything in it must be right. */
    private Wanted accepted(OptionFile file, RequestContext caller) {
        if (file.format() != OptionFile.FORMAT) {
            throw Problem.field("format", FieldError.INVALID);
        }
        if (!file.tenant().equals(caller.tenant())) {
            throw Problem.of(PlatformError.FILE_OF_ANOTHER_COMPANY, "the file belongs to " + file.tenant(), file.tenant());
        }
        var wanted = wanted(file, caller);
        if (!wanted.wrong().isEmpty()) {
            throw Problem.fields(wanted.wrong().values().stream().distinct().map(key -> FieldError.of("sections." + key.place() + "." + key.name(), FieldError.INVALID)).toList());
        }
        return wanted;
    }

    private Wanted wanted(OptionFile file, RequestContext caller) {
        var wanted = new Wanted(new TreeMap<>(), new TreeSet<>(), new TreeMap<>());
        file.sections().forEach((place, options) -> options.forEach((name, entry) -> {
            var key = new Key(place, name);
            var read = places.find(place, name, caller.tenant()).map(setting -> optionValues.read(place, setting, entry.value(), entry.locked())).orElse(null);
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

    private OptionDifferences answer(Wanted wanted, RequestContext caller) {
        var screens = places.screens(caller.locale());
        var differences = new ArrayList<OptionDifference>();
        var now = now(caller);
        var company = new SettingResolver(declared, now.entrySet().stream()
                .map(one -> new Stored(one.getKey().place(), one.getKey().name(), false, one.getValue().value(), one.getValue().locked())).toList());
        for (Key key : differing(now, wanted)) {
            var type = places.find(key.place(), key.name()).orElseThrow().type();
            boolean columns = type == SettingType.COLUMNS;
            var had = now.get(key);
            var then = wanted.values().get(key);
            String label = key.place().startsWith(SettingResolver.BLOCK) ? places.blockLabel(key.place(), caller.locale()) : screens.get(key.place());
            differences.add(new OptionDifference(key.place(), label, key.name(), places.label(key.place(), key.name(), company, caller.locale()),
                    type, valueOf(had), valueOf(then), columns ? isLocked(had) : null, columns ? isLocked(then) : null,
                    columns ? places.columns(key.place(), company, caller.locale()) : null));
        }
        return new OptionDifferences(versions.current().getNumber(), differences, List.copyOf(wanted.wrong().keySet()));
    }

    private static JsonNode valueOf(Entry entry) {
        return entry == null ? null : entry.value();
    }

    private static boolean isLocked(Entry entry) {
        return entry != null && entry.locked();
    }

    /** The values that count today. Those of screens outside the package are not among them, so nothing here touches them. */
    private Map<Key, Entry> now(RequestContext caller) {
        var now = new TreeMap<Key, Entry>();
        for (SettingValue value : values.findByLoginIdIsNull()) {
            places.find(value.getPlace(), value.getName(), caller.tenant())
                    .map(setting -> optionValues.read(value.getPlace(), setting, json.readTree(value.getValue()), value.isLocked()).counts())
                    .ifPresent(entry -> now.put(new Key(value.getPlace(), value.getName()), entry));
        }
        return now;
    }

    private static List<Key> differing(Map<Key, Entry> now, Wanted wanted) {
        var keys = new TreeSet<>(now.keySet());
        keys.addAll(wanted.values().keySet());
        keys.removeAll(new HashSet<>(wanted.leftOut()));
        return keys.stream().filter(key -> !Objects.equals(now.get(key), wanted.values().get(key))).toList();
    }

    private void apply(Wanted wanted, int compared, RequestContext caller) {
        var version = versions.lock();
        Problem.checkVersion(compared, version.getNumber());
        var differing = differing(now(caller), wanted);
        for (Key key : differing) {
            var stored = values.findByPlaceAndNameAndLoginIdIsNull(key.place(), key.name());
            var then = wanted.values().get(key);
            if (then == null) {
                stored.ifPresent(values::delete);
            } else {
                var value = stored.orElseGet(() -> new SettingValue(key.place(), key.name(), null));
                optionValues.write(places.find(key.place(), key.name()).orElseThrow(), then, value);
                values.save(value);
            }
        }
        if (!differing.isEmpty()) {
            version.next();
        }
    }
}
