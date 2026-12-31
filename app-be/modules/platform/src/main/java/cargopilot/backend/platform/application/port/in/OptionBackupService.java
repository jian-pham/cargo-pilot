package cargopilot.backend.platform.application.port.in;

/** The backups that the application makes of the options of every company, by itself. */
public interface OptionBackupService {
    /** Makes those of the weeks and months that have ended and have none yet. A company where it fails does not keep the others from theirs. */
    void run();
}
