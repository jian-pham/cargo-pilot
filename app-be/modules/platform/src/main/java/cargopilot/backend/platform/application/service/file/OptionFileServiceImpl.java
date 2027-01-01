package cargopilot.backend.platform.application.service.file;

import cargopilot.backend.common.error.Problem;
import cargopilot.backend.common.security.PackageCheck;
import cargopilot.backend.common.time.UserTime;
import cargopilot.backend.common.web.RequestContext;
import cargopilot.backend.platform.application.dto.option.BackupDetailResponse;
import cargopilot.backend.platform.application.dto.option.BackupResponse;
import cargopilot.backend.platform.application.dto.option.OptionDifferences;
import cargopilot.backend.platform.application.dto.option.OptionFile;
import cargopilot.backend.platform.application.port.in.OptionFileService;
import cargopilot.backend.platform.application.port.out.OptionBackupStore;
import cargopilot.backend.platform.application.port.out.OptionVersionStore;
import cargopilot.backend.platform.application.port.out.SettingValueStore;
import cargopilot.backend.platform.application.service.option.util.OptionKey;
import cargopilot.backend.platform.application.service.option.util.OptionPlaces;
import cargopilot.backend.platform.application.service.option.util.OptionValues;
import cargopilot.backend.platform.domain.model.OptionBackup;
import cargopilot.backend.platform.domain.model.SettingValue;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.json.JsonMapper;

/** What only reads sees one moment: the values and their version belong together, whoever saves meanwhile. */
@Service
@Transactional(readOnly = true, isolation = Isolation.REPEATABLE_READ)
class OptionFileServiceImpl implements OptionFileService {
    private final OptionFileReader reader;
    private final OptionFileWriter writer;
    private final OptionComparison comparison;
    private final OptionPlaces places;
    private final OptionValues optionValues;
    private final SettingValueStore values;
    private final OptionVersionStore versions;
    private final OptionBackupStore backups;
    private final PackageCheck packages;
    private final JsonMapper json;

    OptionFileServiceImpl(OptionFileReader reader, OptionFileWriter writer, OptionComparison comparison, OptionPlaces places, OptionValues optionValues,
            SettingValueStore values, OptionVersionStore versions, OptionBackupStore backups, PackageCheck packages, JsonMapper json) {
        this.reader = reader;
        this.writer = writer;
        this.comparison = comparison;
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
        return writer.file(caller.tenant(), writer.now(caller.tenant()));
    }

    /** For a backup, also what the package does not have at the moment: missing would mean that it was never set. */
    OptionFile everything(String tenant) {
        return writer.file(tenant, writer.everything());
    }

    @Override
    public OptionDifferences compare(OptionFile file, RequestContext caller) {
        return comparison.with(reader.accepted(file, caller.tenant()), caller);
    }

    @Override
    @Transactional
    public void load(OptionFile file, int version, RequestContext caller) {
        packages.requireSaving(caller.tenant());
        apply(reader.accepted(file, caller.tenant()), version, caller.tenant());
    }

    @Override
    public List<BackupResponse> backups(RequestContext caller) {
        return backups.findAllByOrderByCreatedAtDescIdDesc().stream().map(backup -> toResponse(backup, read(backup), caller)).toList();
    }

    @Override
    public BackupDetailResponse backup(long id, RequestContext caller) {
        var backup = existing(id);
        var file = read(backup);
        var wanted = reader.readable(file, caller.tenant());
        return new BackupDetailResponse(toResponse(backup, file, caller),
                new OptionFile(file.format(), file.tenant(), file.version(), file.savedBy(), file.savedAt(), OptionFileWriter.sections(wanted.values())), comparison.with(wanted, caller));
    }

    @Override
    @Transactional
    public void restore(long id, int version, RequestContext caller) {
        packages.requireSaving(caller.tenant());
        apply(reader.readable(read(existing(id)), caller.tenant()), version, caller.tenant());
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

    private void apply(WantedOptions wanted, int compared, String tenant) {
        var version = versions.lock();
        Problem.checkVersion(compared, version.getNumber());
        var differing = wanted.differingFrom(writer.now(tenant));
        for (OptionKey key : differing) {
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
