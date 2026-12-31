package cargopilot.backend.platform.application.port.in;

import cargopilot.backend.common.web.RequestContext;
import cargopilot.backend.platform.application.dto.option.BackupDetailResponse;
import cargopilot.backend.platform.application.dto.option.BackupResponse;
import cargopilot.backend.platform.application.dto.option.OptionDifferences;
import cargopilot.backend.platform.application.dto.option.OptionFile;
import java.util.List;

/** The options of a company as one file, and the backups, which are such files (02-design/settings-file.md). */
public interface OptionFileService {
    OptionFile export(RequestContext caller);

    /** What loading the file would change. Changes nothing. */
    OptionDifferences compare(OptionFile file, RequestContext caller);

    /**
     * The options are those of the file afterwards, or nothing has changed.
     *
     * @param version of the options that the user compared the file with
     */
    void load(OptionFile file, int version, RequestContext caller);

    /** The newest first. */
    List<BackupResponse> backups(RequestContext caller);

    BackupDetailResponse backup(long id, RequestContext caller);

    void restore(long id, int version, RequestContext caller);
}
