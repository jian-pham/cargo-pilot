package cargopilot.backend.platform.application.service.option;

import static org.assertj.core.api.Assertions.assertThat;

import cargopilot.backend.RunningApplication;
import cargopilot.backend.common.tenancy.TenantContext;
import cargopilot.backend.common.tenancy.port.TenantRegistry;
import cargopilot.backend.platform.domain.model.BackupKind;
import java.time.LocalDate;
import java.util.List;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.simple.JdbcClient;

/** AC-8 of app-document/01-business/tenant-options.md. The job looks for itself once when the application starts, so each test begins without backups. */
class OptionBackupJobTest extends RunningApplication {
    @Autowired
    OptionBackupServiceImpl job;
    @Autowired
    TenantRegistry tenants;
    @Autowired
    JdbcClient jdbc;

    @BeforeEach
    @AfterEach
    void nothing() {
        sql("delete from platform.option_backup");
        sql("delete from platform.setting_value where login_id is null");
    }

    private void sql(String statement) {
        TenantContext.call("acme", () -> jdbc.sql(statement).update());
    }

    private List<String> made() {
        return TenantContext.call("acme", () -> jdbc.sql("select kind || ' ' || period from platform.option_backup order by kind, period").query(String.class).list());
    }

    @Test
    void aWeekGoesFromMondayToSunday() {
        assertThat(BackupKind.WEEK.lastEnded(LocalDate.parse("2026-12-27"))).as("Sunday, the week still runs").isEqualTo("2026-12-14");
        assertThat(BackupKind.WEEK.lastEnded(LocalDate.parse("2026-12-28"))).as("Monday").isEqualTo("2026-12-21");
        assertThat(BackupKind.MONTH.lastEnded(LocalDate.parse("2026-12-31"))).isEqualTo("2026-11-01");
        assertThat(BackupKind.MONTH.lastEnded(LocalDate.parse("2027-01-01"))).isEqualTo("2026-12-01");
    }

    @Test
    void ac8EachPeriodHasOneBackupWithTheOptionsOfThen() {
        sql("insert into platform.setting_value (place, name, value, created_by, created_at, updated_by, updated_at) "
                + "values ('MDM_CMP_PTN', 'page-size', '100', 'x', now(), 'x', now())");
        job.look("acme", LocalDate.parse("2026-12-24"));
        assertThat(made()).containsExactly("MONTH 2026-11-01", "WEEK 2026-12-14");
        sql("update platform.setting_value set value = '20' where login_id is null");
        job.look("acme", LocalDate.parse("2026-12-27"));
        assertThat(made()).hasSize(2);
        assertThat(TenantContext.call("acme", () -> jdbc.sql("select distinct content #>> '{sections,MDM_CMP_PTN,page-size,value}' from platform.option_backup")
                .query(String.class).list())).containsExactly("100");
        // The application was off for three weeks: only the last one can still be made.
        job.look("acme", LocalDate.parse("2027-01-19"));
        assertThat(made()).containsExactly("MONTH 2026-11-01", "MONTH 2026-12-01", "WEEK 2026-12-14", "WEEK 2027-01-11");
    }

    @Test
    void eightWeeksAndTwelveMonthsAreKept() {
        for (var day = LocalDate.parse("2025-01-06"); day.isBefore(LocalDate.parse("2026-06-02")); day = day.plusWeeks(1)) {
            job.look("acme", day);
        }
        assertThat(made().stream().filter(one -> one.startsWith("WEEK"))).hasSize(8).startsWith("WEEK 2026-04-06").endsWith("WEEK 2026-05-25");
        assertThat(made().stream().filter(one -> one.startsWith("MONTH"))).hasSize(12).startsWith("MONTH 2025-06-01").endsWith("MONTH 2026-05-01");
        assertThat(TenantContext.call("acme", () -> jdbc.sql("select count(*) from common.change_log where entity = 'OptionBackup'").query(Integer.class).single()))
                .as("the history does not keep them").isZero();
    }

    @Test
    void theJobAsksEachCompanyForItsTimeZone() {
        assertThat(tenants.zoneOf("acme")).isNotNull();
        assertThat(tenants.zoneOf("nobody")).isNull();
        job.run();
        assertThat(made()).hasSize(2);
    }
}
