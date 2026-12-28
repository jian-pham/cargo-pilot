package dev.cargopilot.catalog.application.service.copy;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.assertj.core.api.Assertions.catchThrowable;

import dev.cargopilot.catalog.adapter.out.persistence.CatalogFailureAnalyzer;
import dev.cargopilot.catalog.adapter.out.tenantdb.ProductDifference;
import dev.cargopilot.catalog.application.service.copy.CatalogCopy.Company;
import dev.cargopilot.catalog.application.service.copy.CatalogCopy.Period;
import dev.cargopilot.catalog.application.service.copy.CatalogCopy.ProgramState;
import dev.cargopilot.common.tenancy.PackageUse;
import dev.cargopilot.common.tenancy.port.TenantPackages.Subscribed;
import dev.cargopilot.platform.api.ProductMenuService.Product;
import dev.cargopilot.platform.api.ProgramButton;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Map;
import java.util.Set;
import org.junit.jupiter.api.Test;

/** AC-5, day by day. */
class CatalogCopyTest {
    private static final LocalDate LAST_DAY = LocalDate.of(2026, 3, 31);

    private static Company company(Period... periods) {
        return new Company("x", ZoneOffset.UTC, "CAD", Map.of(), List.of(periods));
    }

    private static Period period(LocalDate from, LocalDate to, String... programs) {
        return new Period(from, to, Set.of(programs), programs.length);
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

    /** Menu, AC-4 */
    @Test
    void turnedOffComesBeforeThePackageAndWhatIsNotSoldNeedsNone() {
        var company = company(period(LocalDate.of(2026, 1, 1), LAST_DAY, "A"));
        var late = LAST_DAY.plusDays(15);
        assertThat(CatalogCopy.useOf(company, "A", new ProgramState(true, false), LAST_DAY)).isEqualTo(PackageUse.OFF);
        assertThat(CatalogCopy.useOf(company, "A", new ProgramState(true, false), late)).isEqualTo(PackageUse.OFF);
        assertThat(CatalogCopy.useOf(company, "A", new ProgramState(true, true), late)).isEqualTo(PackageUse.ENDED);
        assertThat(CatalogCopy.useOf(company, "B", new ProgramState(false, true), late)).isEqualTo(PackageUse.FULL);
        assertThat(CatalogCopy.useOf(company, "B", new ProgramState(false, false), LAST_DAY)).isEqualTo(PackageUse.OFF);
    }

    /** The application does not start when no company agrees with the catalog, and does when one of them does. */
    @Test
    void theStartFailsOnlyWhenEveryDatabaseDiffers() {
        var copy = new CatalogCopy(null, null, null, null, null, null, null, null);
        copy.mustHaveAgreed();
        var other = new Product(List.of(), Set.of("NEW"), Set.of(new ProgramButton("NEW", "new:read")));
        assertThatThrownBy(() -> copy.compare(other)).isInstanceOf(ProductDifference.class).hasMessageContaining("NEW not in the catalog").hasMessageContaining("new:read");
        assertThatThrownBy(copy::mustHaveAgreed).isInstanceOf(ProductDifference.class);
        assertThat(new CatalogFailureAnalyzer().analyze(new IllegalStateException(catchThrowable(copy::mustHaveAgreed))).getAction()).contains("new migration");
        copy.compare(new Product(List.of(), Set.of(), Set.of()));
        copy.mustHaveAgreed();
    }

    @Test
    void theNewPackageCountsFromItsFirstDay() {
        var company = company(period(LocalDate.of(2026, 1, 1), LAST_DAY, "A"), period(LAST_DAY.plusDays(1), null, "B"));
        assertThat(company.useOf("A", LAST_DAY)).isEqualTo(PackageUse.FULL);
        assertThat(company.useOf("B", LAST_DAY)).isEqualTo(PackageUse.NOT_IN_PACKAGE);
        assertThat(company.useOf("A", LAST_DAY.plusDays(1))).isEqualTo(PackageUse.NOT_IN_PACKAGE);
        assertThat(company.useOf("B", LAST_DAY.plusDays(1))).isEqualTo(PackageUse.FULL);
    }

    @Test
    void theSubscriptionItselfHasTheSameDaysAndItsMostUsers() {
        var company = company(period(LocalDate.of(2026, 1, 1), LAST_DAY, "A", "B"));
        assertThat(company.subscriptionOn(LocalDate.of(2025, 12, 31))).isEqualTo(new Subscribed(PackageUse.NOT_IN_PACKAGE, 0));
        assertThat(company.subscriptionOn(LAST_DAY)).isEqualTo(new Subscribed(PackageUse.FULL, 2));
        assertThat(company.subscriptionOn(LAST_DAY.plusDays(14))).isEqualTo(new Subscribed(PackageUse.READ_ONLY, 2));
        assertThat(company.subscriptionOn(LAST_DAY.plusDays(15))).isEqualTo(new Subscribed(PackageUse.ENDED, 2));
    }
}
