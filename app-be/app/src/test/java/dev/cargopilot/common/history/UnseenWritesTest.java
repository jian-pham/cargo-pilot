package dev.cargopilot.common.history;

import static org.assertj.core.api.Assertions.assertThat;

import com.tngtech.archunit.base.DescribedPredicate;
import com.tngtech.archunit.core.domain.JavaClass;
import com.tngtech.archunit.core.importer.ClassFileImporter;
import com.tngtech.archunit.core.importer.ImportOption;
import dev.cargopilot.common.history.adapter.persistence.HistoryMonths;
import java.util.TreeSet;
import org.junit.jupiter.api.Test;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.jdbc.core.simple.JdbcClient;

/**
 * Hibernate reports no query that changes rows by itself, and no SQL by hand, so the history misses them (ADR 0019, point 4). These
 * are allowed because no business value is in them. A new one needs the same reason; anything else goes through its entity.
 */
class UnseenWritesTest {
    private static final String CATALOG = "dev.cargopilot.catalog";

    private final Iterable<JavaClass> classes = new ClassFileImporter().withImportOption(new ImportOption.DoNotIncludeTests()).importPackages("dev.cargopilot")
            .that(DescribedPredicate.describe("outside the catalog", type -> !type.getPackageName().startsWith(CATALOG)));

    @Test
    void onlyTechnicalValuesChangeWithoutAnEntity() {
        var queries = new TreeSet<String>();
        var byHand = new TreeSet<String>();
        for (JavaClass type : classes) {
            type.getMethods().stream().filter(method -> method.isAnnotatedWith(Modifying.class))
                    .forEach(method -> queries.add(type.getSimpleName() + "." + method.getName()));
            if (type.getDirectDependenciesFromSelf().stream().anyMatch(dependency -> dependency.getTargetClass().isEquivalentTo(JdbcClient.class))) {
                byHand.add(type.getSimpleName());
            }
        }
        // Failures and locks of a sign-in, and the end of sessions.
        assertThat(queries).containsExactly("AccountRepository.clearFailures", "AppUserRepository.countFailure",
                "SessionTokenRepository.revokeFamiliesOf", "SessionTokenRepository.revokeFamily");
        // Messages on their way out, the history itself, and the keys of calls, which live for a day.
        assertThat(byHand).containsExactly("ActivityLog", "CallStore", "CallStores", "History", "HistoryMonths", "Outbox", "OutboxRelay");
    }
}
