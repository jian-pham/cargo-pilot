package dev.cargopilot.platform.service.impl;

import dev.cargopilot.common.error.FieldError;
import dev.cargopilot.common.error.Problem;
import dev.cargopilot.common.security.PackageCheck;
import dev.cargopilot.common.time.UserTime;
import dev.cargopilot.common.web.RequestContext;
import dev.cargopilot.platform.constant.PlatformError;
import dev.cargopilot.platform.dto.BackupDetailResponse;
import dev.cargopilot.platform.dto.BackupResponse;
import dev.cargopilot.platform.dto.OptionDifference;
import dev.cargopilot.platform.dto.OptionDifferences;
import dev.cargopilot.platform.dto.OptionFile;
import dev.cargopilot.platform.entity.OptionBackup;
import dev.cargopilot.platform.entity.SettingValue;
import dev.cargopilot.platform.repository.OptionBackupRepository;
import dev.cargopilot.platform.repository.OptionVersionRepository;
import dev.cargopilot.platform.repository.SettingValueRepository;
import dev.cargopilot.platform.service.OptionFileService;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.TreeMap;
import java.util.TreeSet;
import java.util.function.BiPredicate;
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

    /** What a file says that counts here, and what does not. */
    private record Wanted(Map<Key, JsonNode> values, Set<Key> leftOut) {}

    private final OptionPlaces places;
    private final SettingValueRepository values;
    private final OptionVersionRepository versions;
    private final OptionBackupRepository backups;
    private final PackageCheck packages;
    private final JsonMapper json;

    OptionFileServiceImpl(OptionPlaces places, SettingValueRepository values, OptionVersionRepository versions, OptionBackupRepository backups,
            PackageCheck packages, JsonMapper json) {
        this.places = places;
        this.values = values;
        this.versions = versions;
        this.backups = backups;
        this.packages = packages;
        this.json = json;
    }

    @Override
    public OptionFile export(RequestContext caller) {
        return file(caller.tenant(), (place, name) -> places.find(place, name, caller.tenant()).isPresent());
    }

    /** For a backup, also what the package does not have at the moment: missing would mean that it was never set. */
    OptionFile everything(String tenant) {
        return file(tenant, (place, name) -> places.find(place, name).isPresent());
    }

    private OptionFile file(String tenant, BiPredicate<String, String> shown) {
        var version = versions.current();
        var sections = new TreeMap<String, Map<String, OptionFile.Entry>>();
        values.findByLoginIdIsNull().stream().filter(value -> shown.test(value.getPlace(), value.getName())).forEach(value ->
                sections.computeIfAbsent(value.getPlace(), place -> new TreeMap<>()).put(value.getName(), new OptionFile.Entry(json.readTree(value.getValue()))));
        boolean changed = version.getNumber() > 0;
        return new OptionFile(OptionFile.FORMAT, tenant, version.getNumber(), changed ? version.getUpdatedBy() : null,
                changed ? version.getUpdatedAt().truncatedTo(ChronoUnit.SECONDS).toString() : null, sections);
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
        var shown = new TreeMap<String, Map<String, OptionFile.Entry>>();
        wanted.values().forEach((key, value) -> shown.computeIfAbsent(key.place(), place -> new TreeMap<>()).put(key.name(), new OptionFile.Entry(value)));
        return new BackupDetailResponse(toResponse(backup, file, caller),
                new OptionFile(file.format(), file.tenant(), file.version(), file.savedBy(), file.savedAt(), shown), answer(wanted, caller));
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
        if (!wanted.leftOut().isEmpty()) {
            throw Problem.fields(wanted.leftOut().stream().map(key -> FieldError.of("sections." + key.place() + "." + key.name(), FieldError.INVALID)).toList());
        }
        return wanted;
    }

    private Wanted wanted(OptionFile file, RequestContext caller) {
        var wanted = new Wanted(new TreeMap<>(), new TreeSet<>());
        file.sections().forEach((place, options) -> options.forEach((name, entry) -> {
            var key = new Key(place, name);
            if (places.find(place, name, caller.tenant()).filter(setting -> setting.allows(entry.value())).isPresent()) {
                wanted.values().put(key, entry.value());
            } else {
                wanted.leftOut().add(key);
            }
        }));
        return wanted;
    }

    private OptionDifferences answer(Wanted wanted, RequestContext caller) {
        var screens = places.screens(caller.locale());
        var differences = new ArrayList<OptionDifference>();
        var now = now(caller);
        for (Key key : differing(now, wanted)) {
            String label = key.place().startsWith(SettingResolver.BLOCK) ? places.blockLabel(key.place(), caller.locale()) : screens.get(key.place());
            differences.add(new OptionDifference(key.place(), label, key.name(), places.label(key.place(), key.name(), caller.locale()),
                    places.find(key.place(), key.name()).orElseThrow().type(), now.get(key), wanted.values().get(key)));
        }
        return new OptionDifferences(versions.current().getNumber(), differences, wanted.leftOut().stream().map(Key::toString).toList());
    }

    /** The values that count today. Those of screens outside the package are not among them, so nothing here touches them. */
    private Map<Key, JsonNode> now(RequestContext caller) {
        var now = new TreeMap<Key, JsonNode>();
        for (SettingValue value : values.findByLoginIdIsNull()) {
            var stored = json.readTree(value.getValue());
            if (places.find(value.getPlace(), value.getName(), caller.tenant()).filter(setting -> setting.allows(stored)).isPresent()) {
                now.put(new Key(value.getPlace(), value.getName()), stored);
            }
        }
        return now;
    }

    private static List<Key> differing(Map<Key, JsonNode> now, Wanted wanted) {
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
                value.setValue(then.toString());
                values.save(value);
            }
        }
        if (!differing.isEmpty()) {
            version.next();
        }
    }
}
