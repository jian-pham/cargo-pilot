package cargopilot.backend.common.logging.adapter.persistence;

import cargopilot.backend.common.logging.SqlTotals;
import java.sql.SQLException;
import java.util.List;
import java.util.stream.Collectors;
import net.ttddyy.dsproxy.ExecutionInfo;
import net.ttddyy.dsproxy.QueryInfo;
import net.ttddyy.dsproxy.listener.QueryExecutionListener;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

/** Every statement that reaches the driver, from JPA and JdbcClient alike. Values stay question marks: they are customer data. */
public class SqlLog implements QueryExecutionListener {
    private static final Logger log = LoggerFactory.getLogger("cargopilot.sql");

    private final long slowMillis;

    public SqlLog(long slowMillis) {
        this.slowMillis = slowMillis;
    }

    @Override
    public void beforeQuery(ExecutionInfo execution, List<QueryInfo> queries) {}

    @Override
    public void afterQuery(ExecutionInfo execution, List<QueryInfo> queries) {
        long millis = execution.getElapsedTime();
        SqlTotals.add(millis);
        if (!execution.isSuccess()) {
            // Without the driver's message, which can quote values.
            String state = execution.getThrowable() instanceof SQLException sql ? sql.getSQLState() : String.valueOf(execution.getThrowable());
            log.warn("failed sql {}ms state {}: {}", millis, state, text(queries));
        } else if (millis >= slowMillis) {
            log.warn("slow sql {}ms: {}", millis, text(queries));
        } else if (log.isDebugEnabled()) {
            log.debug("sql {}ms: {}", millis, text(queries));
        }
    }

    private static String text(List<QueryInfo> queries) {
        return queries.stream().map(query -> query.getQuery().replaceAll("\\s+", " ").strip()).collect(Collectors.joining("; "));
    }
}
