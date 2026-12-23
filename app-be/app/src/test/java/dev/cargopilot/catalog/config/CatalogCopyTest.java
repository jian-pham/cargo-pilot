package dev.cargopilot.catalog.config;

import static org.assertj.core.api.Assertions.assertThat;

import dev.cargopilot.catalog.config.CatalogCopy.Company;
import dev.cargopilot.catalog.config.CatalogCopy.Period;
import dev.cargopilot.common.tenancy.PackageUse;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Set;
import org.junit.jupiter.api.Test;

/** AC-5, day by day. */
class CatalogCopyTest {
    private static final LocalDate LAST_DAY = LocalDate.of(2026, 3, 31);

    private static Company company(Period... periods) {
        return new Company("x", ZoneOffset.UTC, List.of(periods));
    }

    private static Period period(LocalDate from, LocalDate to, String... programs) {
        return new Period(from, to, Set.of(programs));
    }

    @Test
    void readingWorksFor14DaysAfterTheLastOne() {
        var company = company(period(LocalDate.of(2026, 1, 1), LAST_DAY, "A"));
        assertThat(company.useOf("A", LocalDate.of(2025, 12, 31))).isEqualTo(PackageUse.NOT_IN_PACKAGE);
        assertThat(company.useOf("A", LocalDate.of(2026, 1, 1))).isEqualTo(PackageUse.FULL);
        assertThat(company.useOf("A", LAST_DAY)).isEqualTo(PackageUse.FULL);
        assertThat(company.useOf("A", LAST_DAY.plusDays(1))).isEqualTo(PackageUse.READ_ONLY);
        assertThat(company.useOf("A", LAST_DAY.plusDays(14))).isEqualTo(PackageUse.READ_ONLY);
        assertThat(company.useOf("B", LAST_DAY.plusDays(14))).isEqualTo(PackageUse.NOT_IN_PACKAGE);
        assertThat(company.useOf("A", LAST_DAY.plusDays(15))).isEqualTo(PackageUse.ENDED);
    }

    @Test
    void theNewPackageCountsFromItsFirstDay() {
        var company = company(period(LocalDate.of(2026, 1, 1), LAST_DAY, "A"), period(LAST_DAY.plusDays(1), null, "B"));
        assertThat(company.useOf("A", LAST_DAY)).isEqualTo(PackageUse.FULL);
        assertThat(company.useOf("B", LAST_DAY)).isEqualTo(PackageUse.NOT_IN_PACKAGE);
        assertThat(company.useOf("A", LAST_DAY.plusDays(1))).isEqualTo(PackageUse.NOT_IN_PACKAGE);
        assertThat(company.useOf("B", LAST_DAY.plusDays(1))).isEqualTo(PackageUse.FULL);
    }
}
