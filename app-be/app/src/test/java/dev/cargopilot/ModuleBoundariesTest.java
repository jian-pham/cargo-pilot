package dev.cargopilot;

import static com.tngtech.archunit.lang.syntax.ArchRuleDefinition.classes;
import static com.tngtech.archunit.lang.syntax.ArchRuleDefinition.noClasses;
import static org.assertj.core.api.Assertions.assertThat;

import com.tngtech.archunit.core.domain.JavaClass;
import com.tngtech.archunit.core.domain.JavaClasses;
import com.tngtech.archunit.core.domain.JavaField;
import com.tngtech.archunit.core.importer.ClassFileImporter;
import com.tngtech.archunit.core.importer.ImportOption;
import dev.cargopilot.common.persistence.BaseEntity;
import dev.cargopilot.common.repeat.Once;
import jakarta.persistence.CollectionTable;
import jakarta.persistence.Entity;
import jakarta.persistence.JoinTable;
import jakarta.persistence.Table;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.TreeSet;
import java.util.regex.Pattern;
import java.util.stream.Collectors;
import java.util.stream.Stream;
import org.junit.jupiter.api.Test;
import org.springframework.boot.webmvc.error.ErrorController;
import org.springframework.data.repository.NoRepositoryBean;
import org.springframework.data.repository.Repository;
import org.springframework.stereotype.Service;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RestController;

/** What keeps a module ready to become a service. A new directory under modules/ is checked without editing this. */
class ModuleBoundariesTest {
    private static final String ROOT = "dev.cargopilot.";
    private static final Set<String> PACKAGES = Set.of(".api", ".config", ".constant", ".controller", ".dto", ".entity", ".mapper",
            ".repository", ".service", ".service.impl");
    private static final Path MODULES = Path.of("../modules");
    private static final Pattern SQL_TABLE = Pattern.compile("(?i)\\b(?:from|join|into|update)\\s+(?!(?:set|fetch)\\b)([a-z_]+)(\\.[a-z_]+)?(?=[\\s\"(])");
    private static final Pattern STRING = Pattern.compile("(?s)\"\"\".*?\"\"\"|\"(?:\\\\.|[^\"\\\\\\n])*\"");

    private final JavaClasses classes = new ClassFileImporter().withImportOption(new ImportOption.DoNotIncludeTests()).importPackages("dev.cargopilot");

    private static List<String> modules() throws IOException {
        try (var dirs = Files.list(MODULES)) {
            return dirs.filter(Files::isDirectory).map(d -> d.getFileName().toString()).sorted().toList();
        }
    }

    private static String partOf(JavaClass type) {
        String name = type.getPackageName() + ".";
        return name.startsWith(ROOT) ? name.substring(ROOT.length()).split("\\.")[0] : "";
    }

    @Test
    void codeReachesAnotherModuleOnlyThroughItsApiPackage() throws IOException {
        var modules = Set.copyOf(modules());
        var violations = new ArrayList<String>();
        for (JavaClass type : classes) {
            String from = partOf(type);
            for (var dependency : type.getDirectDependenciesFromSelf()) {
                JavaClass target = dependency.getTargetClass();
                String to = partOf(target);
                boolean crossesIn = modules.contains(to) && !to.equals(from);
                boolean viaApi = !from.equals("common") && (target.getPackageName() + ".").startsWith(ROOT + to + ".api.");
                if (crossesIn && !viaApi) {
                    violations.add(dependency.getDescription());
                }
            }
        }
        assertThat(modules).contains("platform", "master");
        assertThat(violations).isEmpty();
    }

    @Test
    void everyEntityExtendsTheBaseEntity() {
        var entities = entities().toList();
        assertThat(entities).isNotEmpty();
        assertThat(entities).allSatisfy(type -> assertThat(type.isAssignableTo(BaseEntity.class)).as(type.getName()).isTrue());
    }

    /**
     * Reads SQL and JPQL alike. A name with a dot is a table and its schema, or in JPQL a field of an alias. A name
     * without one must be an entity of the module: JPQL finds the entities of every module, whatever Java can see.
     */
    @Test
    void queriesNameOnlyTheModulesOwnTablesAndEntities() throws IOException {
        var schemas = new HashSet<>(modules());
        schemas.add("common");
        var violations = new ArrayList<String>();
        int statements = 0;
        for (String module : modules()) {
            var entities = entities().filter(type -> partOf(type).equals(module)).map(JavaClass::getSimpleName).toList();
            try (var files = Files.walk(MODULES.resolve(module).resolve("src/main/java"))) {
                for (Path file : files.filter(f -> f.toString().endsWith(".java")).toList()) {
                    var strings = STRING.matcher(Files.readString(file));
                    while (strings.find()) {
                        var tables = SQL_TABLE.matcher(strings.group());
                        while (tables.find()) {
                            statements++;
                            String name = tables.group(1);
                            boolean own = tables.group(2) == null ? entities.contains(name)
                                    : name.equalsIgnoreCase(module) || !schemas.contains(name.toLowerCase(Locale.ROOT));
                            if (!own) {
                                violations.add(file.getFileName() + ": " + tables.group().strip());
                            }
                        }
                    }
                }
            }
        }
        assertThat(statements).isPositive();
        assertThat(violations).isEmpty();
    }

    @Test
    void entitiesMapOnlyTheModulesOwnSchema() {
        var violations = new ArrayList<String>();
        entities().forEach(type -> {
            String module = partOf(type);
            if (!type.isAnnotatedWith(Table.class) || !type.getAnnotationOfType(Table.class).schema().equals(module)) {
                violations.add(type.getName());
            }
            for (JavaField field : type.getAllFields()) {
                field.tryGetAnnotationOfType(CollectionTable.class).filter(table -> !table.schema().equals(module))
                        .ifPresent(table -> violations.add(field.getFullName()));
                field.tryGetAnnotationOfType(JoinTable.class).filter(table -> !table.schema().equals(module))
                        .ifPresent(table -> violations.add(field.getFullName()));
            }
        });
        assertThat(entities()).isNotEmpty();
        assertThat(violations).isEmpty();
    }

    @Test
    void controllersReachDataOnlyThroughServices() {
        noClasses().that().resideInAPackage(ROOT + "*.controller..")
                .should().dependOnClassesThat().resideInAnyPackage(ROOT + "*.repository..", ROOT + "*.entity..").check(classes);
    }

    @Test
    void nothingBelowTheControllersKnowsThem() {
        noClasses().that().resideInAnyPackage(ROOT + "*.service..", ROOT + "*.repository..", ROOT + "*.entity..", ROOT + "*.mapper..")
                .should().dependOnClassesThat().resideInAPackage(ROOT + "*.controller..").check(classes);
    }

    @Test
    void anApiPackageShowsNoEntity() {
        noClasses().that().resideInAPackage(ROOT + "*.api..")
                .should().dependOnClassesThat().areAnnotatedWith(Entity.class)
                .orShould().beAnnotatedWith(Entity.class).check(classes);
    }

    /** The rules above go by package, so a class in the wrong one would escape them. */
    @Test
    void classesLiveInThePackageOfTheirKind() {
        // The page for errors in common is the one controller outside a module.
        classes().that().areAnnotatedWith(RestController.class).and().areNotAssignableTo(ErrorController.class).should().resideInAPackage(ROOT + "*.controller").check(classes);
        classes().that().areAnnotatedWith(Service.class).should().resideInAPackage(ROOT + "*.service.impl").andShould().haveSimpleNameEndingWith("ServiceImpl").check(classes);
        classes().that().areAnnotatedWith(Entity.class).should().resideInAPackage(ROOT + "*.entity").check(classes);
        // Queries that repositories of several modules inherit are no repository of their own.
        classes().that().areAssignableTo(Repository.class).and().areNotAnnotatedWith(NoRepositoryBean.class).should().resideInAPackage(ROOT + "*.repository").check(classes);
    }

    /** The layout every module has, so that whoever knows one module finds their way in all of them. */
    @Test
    void aModuleHasTheStandardPackagesAndNoOthers() throws IOException {
        var modules = Set.copyOf(modules());
        var violations = classes.stream().filter(type -> modules.contains(partOf(type)))
                .filter(type -> !PACKAGES.contains(type.getPackageName().substring((ROOT + partOf(type)).length())))
                .map(JavaClass::getName).toList();
        assertThat(violations).isEmpty();
    }

    @Test
    void aServiceIsAnInterfaceWithItsImplementationApart() {
        classes().that().resideInAPackage(ROOT + "*.service").should().beInterfaces().check(classes);
        noClasses().that().resideOutsideOfPackage(ROOT + "*.service.impl")
                .should().dependOnClassesThat().resideInAPackage(ROOT + "*.service.impl").check(classes);
        var alone = classes.stream().filter(type -> type.isAnnotatedWith(Service.class))
                .filter(type -> type.getRawInterfaces().stream().noneMatch(i -> i.getSimpleName().concat("Impl").equals(type.getSimpleName())))
                .map(JavaClass::getName).toList();
        assertThat(alone).isEmpty();
    }

    /** ADR 0035. Whoever moves one of these to Saves takes it off the list; a new service is never added to write a business record. */
    @Test
    void aBusinessRecordIsSavedOnlyThroughSaves() {
        var writers = classes.stream().filter(type -> partOf(type).length() > 0 && !partOf(type).equals("common"))
                .filter(type -> type.getMethodCallsFromSelf().stream().anyMatch(call -> call.getTargetOwner().isAssignableTo(Repository.class)
                        && Set.of("save", "saveAll", "saveAndFlush", "saveAllAndFlush", "flush").contains(call.getTarget().getName())))
                .map(JavaClass::getSimpleName).collect(Collectors.toCollection(TreeSet::new));
        assertThat(writers).containsExactlyInAnyOrder(
                // Does not fit the frame: its rows are found by a code that the same save may change, and may be of a program that is not stored yet.
                "ProgramServiceImpl",
                // Settings, the menu, companies, logs and jobs: not decided yet which of them count as business records.
                "AuditTrail", "DevelopmentSeed", "MenuServiceImpl", "OptionBackupJob", "OptionFileServiceImpl", "OptionServiceImpl", "OwnButtons",
                "OwnSettingServiceImpl", "ProgramButtonServiceImpl", "ProgramRuleServiceImpl", "SettingServiceImpl", "StandardMenuServiceImpl", "StartingRoleServiceImpl",
                "SubscriptionPeriods", "SystemSettingServiceImpl", "TenantAnswers", "TenantServiceImpl", "TenantSetupServiceImpl");
    }

    /** ADR 0023. A new POST that creates or saves gets @Once. One that is safe to send twice comes on the list, with its reason. */
    @Test
    void everyPostThatSavesRunsOnce() {
        var without = classes.stream().filter(type -> type.isAnnotatedWith(RestController.class)).flatMap(type -> type.getMethods().stream())
                .filter(method -> method.isAnnotatedWith(PostMapping.class) && !method.isAnnotatedWith(Once.class))
                .map(method -> method.getOwner().getSimpleName() + "." + method.getName()).collect(Collectors.toCollection(TreeSet::new));
        assertThat(without).containsExactlyInAnyOrder(
                // Signing in and out, and choosing a password: a token or a link is spent once by itself.
                "AuthController.login", "AuthController.refresh", "AuthController.logout", "AuthController.logoutEverywhere", "AuthController.choosePassword",
                "SystemAuthController.login", "SystemAuthController.refresh", "SystemAuthController.logout", "SystemAuthController.choosePassword",
                // A new link takes the place of the one before it.
                "UserController.makeLink", "AdministratorController.makeLink", "FirstAdministratorController.makeLink",
                // From one state to another: the second time it is refused, or changes nothing.
                "CustomerController.suspend", "CustomerController.activate", "TenantController.suspend", "TenantController.activate",
                // Has the version that was seen.
                "OptionController.restore",
                // Save nothing.
                "OptionController.compare", "ProgramRuleController.attempt", "TenantController.testConnection");
    }

    private Stream<JavaClass> entities() {
        return classes.stream().filter(type -> type.isAnnotatedWith(Entity.class));
    }
}
