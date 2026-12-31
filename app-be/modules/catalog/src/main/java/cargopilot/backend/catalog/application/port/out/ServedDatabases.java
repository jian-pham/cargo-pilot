package cargopilot.backend.catalog.application.port.out;

import cargopilot.backend.catalog.domain.model.TenantConnection;
import java.util.Collection;

/** The databases of the active companies, each with its connections. A company without one in here is not served. */
public interface ServedDatabases {
    /** One that works and that nobody else can reach yet. Whoever opened it has to serve or close it. */
    interface Opened {
        /** Takes the place of the one before, whose connections end. */
        void serve();

        void close();
    }

    /** At the start: every active company at the same time, and never longer than the configured wait. */
    void openAll(Collection<TenantConnection> connections);

    /**
     * Opens and migrates a database without serving it yet. When that fails it leaves nothing open.
     *
     * @param setup runs last, for this company and in this database; for everybody else nothing has changed yet
     * @throws cargopilot.backend.catalog.domain.error.DatabaseUnusableException with the reason, also when {@code setup} failed
     */
    Opened open(TenantConnection connection, Runnable setup);

    /** Ends connections in use as well. Nothing happens for a company that is not served. */
    void stop(String tenant);
}
