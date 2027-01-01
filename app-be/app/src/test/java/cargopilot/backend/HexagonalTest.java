package cargopilot.backend;

import static com.tngtech.archunit.lang.syntax.ArchRuleDefinition.classes;
import static com.tngtech.archunit.lang.syntax.ArchRuleDefinition.noClasses;
import static org.assertj.core.api.Assertions.assertThat;

import cargopilot.backend.common.persistence.RecordStore;
import com.tngtech.archunit.core.domain.JavaClass;
import com.tngtech.archunit.core.domain.JavaClasses;
import com.tngtech.archunit.core.importer.ClassFileImporter;
import com.tngtech.archunit.core.importer.ImportOption;
import com.tngtech.archunit.lang.ArchRule;
import jakarta.persistence.Entity;
import java.util.Set;
import java.util.regex.Pattern;
import org.junit.jupiter.api.Test;
import org.springframework.data.repository.Repository;
import org.springframework.stereotype.Service;

/** Ports and adapters (ADR 0037): what is inside never knows what is outside. A new module is checked without editing this. */
class HexagonalTest {
    private static final String ROOT = "cargopilot.backend.";
    private static final String DOMAIN = ROOT + "*.domain..";
    private static final String APPLICATION = ROOT + "*.application..";
    private static final String CONFIG = ROOT + "*.config..";
    private static final String IN = ROOT + "*.adapter.in..";
    private static final String OUT = ROOT + "*.adapter.out..";
    private static final Set<String> NOT_A_MODULE = Set.of("common", "docs", "");
    /** A topic is a package more in "dto" and "service" only, and an adapter is named after what it speaks to. */
    private static final Pattern PACKAGES = Pattern.compile(
            "api|config|domain\\.(model|error)|application\\.(port\\.(in|out)|mapper|dto(\\.[a-z]+)?|service(\\.[a-z]+(\\.(save|step|action|util))?)?)|adapter\\.(in|out)\\.[a-z]+");
    /** What an adapter is there to hide. */
    private static final String[] TECHNOLOGY = {"java.sql..", "javax.sql..", "com.zaxxer..", "org.hibernate..", "org.flywaydb..", "io.lettuce..", "com.nimbusds..",
            "org.springframework.jdbc..", "org.springframework.orm..", "org.springframework.data.jpa..", "org.springframework.data.redis..", "org.springframework.amqp..",
            "org.springframework.web..", "org.springframework.http..", "org.springframework.security.oauth2..", "jakarta.servlet.."};

    private final JavaClasses classes = new ClassFileImporter().withImportOption(new ImportOption.DoNotIncludeTests()).importPackages("cargopilot.backend");

    private static String partOf(JavaClass type) {
        String name = type.getPackageName() + ".";
        return name.startsWith(ROOT) ? name.substring(ROOT.length()).split("\\.")[0] : "";
    }

    private void check(ArchRule rule) {
        rule.allowEmptyShould(true).check(classes);
    }

    @Test
    void aModuleHasTheStandardPackagesAndNoOthers() {
        var violations = classes.stream().filter(type -> !NOT_A_MODULE.contains(partOf(type)))
                .filter(type -> !PACKAGES.matcher(type.getPackageName().substring(Math.min(type.getPackageName().length(), (ROOT + partOf(type)).length() + 1))).matches())
                .map(JavaClass::getName).toList();
        assertThat(violations).isEmpty();
    }

    @Test
    void theDomainKnowsNothingAroundIt() {
        check(noClasses().that().resideInAPackage(DOMAIN).should().dependOnClassesThat().resideInAnyPackage(APPLICATION, CONFIG, IN, OUT));
        // The entities are the domain model (ADR 0037, point 4), and JPA has no word for some of what their columns need.
        check(noClasses().that().resideInAPackage(DOMAIN).should().dependOnClassesThat(
                JavaClass.Predicates.resideInAnyPackage(TECHNOLOGY).and(JavaClass.Predicates.resideOutsideOfPackage("org.hibernate.annotations.."))));
    }

    @Test
    void theApplicationKnowsPortsAndNoAdapter() {
        check(noClasses().that().resideInAPackage(APPLICATION).should().dependOnClassesThat().resideInAnyPackage(IN, OUT));
        check(noClasses().that().resideInAPackage(APPLICATION).should().dependOnClassesThat().resideInAnyPackage(TECHNOLOGY));
        check(noClasses().that().resideInAPackage(APPLICATION).should().dependOnClassesThat().areAssignableTo(Repository.class));
    }

    @Test
    void anAdapterKnowsNoAdapterOfTheOtherSide() {
        check(noClasses().that().resideInAPackage(IN).should().dependOnClassesThat().resideInAPackage(OUT));
        check(noClasses().that().resideInAPackage(OUT).should().dependOnClassesThat().resideInAPackage(IN));
    }

    /** What comes in goes through a port, so no caller depends on how something is done. */
    @Test
    void aControllerSeesOnlyPortsOfTheApplication() {
        check(noClasses().that().resideInAPackage(ROOT + "*.adapter.in.web..").should().dependOnClassesThat()
                .resideInAnyPackage(ROOT + "*.application.service..", ROOT + "*.application.port.out..", ROOT + "*.application.mapper.."));
        check(noClasses().that().resideInAPackage(ROOT + "*.adapter.in.web..").should().dependOnClassesThat().areAnnotatedWith(Entity.class));
    }

    @Test
    void aPortIsAnInterface() {
        check(classes().that().resideInAPackage(ROOT + "*.application.port..").and().areTopLevelClasses().should().beInterfaces());
        check(classes().that().areAssignableTo(RecordStore.class).and().areNotAssignableTo(Repository.class).and().resideOutsideOfPackage(ROOT + "common..")
                .should().resideInAPackage(ROOT + "*.application.port.out"));
    }

    /** A repository is found by its port only, and the compiler sees to it. */
    @Test
    void aRepositoryIsNotPublic() {
        check(classes().that().areAssignableTo(Repository.class).and().resideOutsideOfPackage(ROOT + "common..").should().notBePublic());
    }

    @Test
    void aServiceImplementsItsPort() {
        check(noClasses().that().resideInAnyPackage(ROOT + "*.adapter..", ROOT + "*.api..").should().dependOnClassesThat().areAnnotatedWith(Service.class));
    }

    /** Common goes by concern first. What a concern gives the modules knows no adapter of any concern. */
    @Test
    void whatCommonGivesKnowsNoAdapter() {
        check(noClasses().that().resideInAPackage(ROOT + "common..").and().resideOutsideOfPackages(ROOT + "common..adapter..", ROOT + "common..config..")
                .should().dependOnClassesThat().resideInAPackage(ROOT + "common..adapter.."));
    }

    /** They are public only because RecordGate is in the package above. A step that could reach them could leave out a check. */
    @Test
    void onlyTheGateKnowsTheInternalsOfASave() {
        check(noClasses().that().resideOutsideOfPackage(ROOT + "common.saving..").should().dependOnClassesThat().resideInAPackage(ROOT + "common.saving.internal.."));
        check(noClasses().that().resideInAnyPackage(ROOT + "common.saving.step..", ROOT + "common.saving.table..").should().dependOnClassesThat().resideInAPackage(ROOT + "common.saving.internal.."));
    }
}
