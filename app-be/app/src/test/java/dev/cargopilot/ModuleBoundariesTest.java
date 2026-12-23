package dev.cargopilot;

import static org.assertj.core.api.Assertions.assertThat;

import com.tngtech.archunit.core.domain.JavaClass;
import com.tngtech.archunit.core.domain.JavaClasses;
import com.tngtech.archunit.core.importer.ClassFileImporter;
import com.tngtech.archunit.core.importer.ImportOption;
import dev.cargopilot.common.persistence.BaseEntity;
import jakarta.persistence.Entity;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;
import java.util.Set;
import java.util.regex.Pattern;
import org.junit.jupiter.api.Test;

/** What keeps a module ready to become a service. A new directory under modules/ is checked without editing this. */
class ModuleBoundariesTest {
    private static final String ROOT = "dev.cargopilot.";
    private static final Path MODULES = Path.of("../modules");
    private static final Pattern SQL_TABLE = Pattern.compile("(?i)\\b(?:from|join|into|update)\\s+(?!set\\b)([a-z_]+)(\\.[a-z_]+)?(?=[\\s\"(])");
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
        var entities = classes.stream().filter(type -> type.isAnnotatedWith(Entity.class)).toList();
        assertThat(entities).isNotEmpty();
        assertThat(entities).allSatisfy(type -> assertThat(type.isAssignableTo(BaseEntity.class)).as(type.getName()).isTrue());
    }

    @Test
    void sqlNamesOnlyTheModulesOwnSchema() throws IOException {
        var violations = new ArrayList<String>();
        int statements = 0;
        for (String module : modules()) {
            try (var files = Files.walk(MODULES.resolve(module).resolve("src/main/java"))) {
                for (Path file : files.filter(f -> f.toString().endsWith(".java")).toList()) {
                    var strings = STRING.matcher(Files.readString(file));
                    while (strings.find()) {
                        var tables = SQL_TABLE.matcher(strings.group());
                        while (tables.find()) {
                            statements++;
                            if (tables.group(2) == null || !tables.group(1).equals(module)) {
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
}
