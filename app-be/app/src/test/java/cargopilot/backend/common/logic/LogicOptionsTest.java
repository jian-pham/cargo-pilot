package cargopilot.backend.common.logic;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import cargopilot.backend.RunningApplication;
import com.tngtech.archunit.core.domain.JavaClass;
import com.tngtech.archunit.core.domain.JavaClasses;
import com.tngtech.archunit.core.domain.JavaField;
import com.tngtech.archunit.core.importer.ClassFileImporter;
import com.tngtech.archunit.core.importer.ImportOption;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.stream.Collectors;
import javax.sql.DataSource;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.context.MessageSource;
import org.springframework.jdbc.core.simple.JdbcClient;

/** What keeps logic options from becoming a heap of switches (ADR 0036). A new option is checked without editing this. */
class LogicOptionsTest extends RunningApplication {
    @Autowired
    LogicOptions options;

    @Autowired
    MessageSource texts;

    @Autowired
    @Qualifier("catalog")
    DataSource catalog;

    /** The constant itself, and the list of its module that names it, do not make the decision. */
    @Test
    void exactlyOneClassMakesEachDecision() {
        JavaClasses classes = new ClassFileImporter().withImportOption(new ImportOption.DoNotIncludeTests()).importPackages("cargopilot.backend");
        List<JavaField> constants = classes.stream().flatMap(type -> type.getFields().stream()).filter(field -> field.getRawType().isEquivalentTo(LogicOption.class)).toList();
        assertThat(constants).hasSize(options.all().size());
        for (var constant : constants) {
            var readers = constant.getAccessesToSelf().stream().map(access -> access.getOriginOwner()).filter(type -> !type.equals(constant.getOwner()))
                    .filter(type -> !type.getPackageName().endsWith(".config")).map(JavaClass::getName).collect(Collectors.toSet());
            assertThat(readers).as(constant.getFullName()).hasSize(optionOf(constant).isScreenOnly() ? 0 : 1);
        }
    }

    private static LogicOption<?> optionOf(JavaField constant) {
        try {
            var field = constant.reflect();
            field.setAccessible(true);
            return (LogicOption<?>) field.get(null);
        } catch (IllegalAccessException e) {
            throw new IllegalStateException(e);
        }
    }

    @Test
    void eachHasItsTextsInEveryLanguageAndReachesAProgram() {
        var programs = JdbcClient.create(catalog).sql("select code from catalog.program").query(String.class).list();
        for (var option : options.all()) {
            assertThat(option.programs()).as(option.name()).isNotEmpty().isSubsetOf(programs);
            assertThat(option.read(option.write(initialOf(option)))).as(option.name()).isPresent();
            for (var locale : List.of(Locale.ENGLISH, Locale.of("vi"))) {
                assertThat(options.show(Map.of(), "CA", option.programs().stream().collect(Collectors.toMap(code -> code, code -> code)), locale)).isNotEmpty();
            }
            assertThat(texts.getMessage("logic." + option.name(), null, Locale.of("vi"))).isNotEqualTo(texts.getMessage("logic." + option.name(), null, Locale.ENGLISH));
        }
    }

    @SuppressWarnings("unchecked")
    private static <T> T initialOf(LogicOption<?> option) {
        return (T) option.initial();
    }

    @Test
    void aNumberHasOneTextAndStaysInItsLimits() {
        var limit = LogicOption.number("x", "0", "0", "100");
        assertThat(limit.tidy(" 10.500 ")).contains("10.5");
        assertThat(limit.tidy("1e2")).contains("100");
        for (String wrong : List.of("", "ten", "-1", "100.01", "0.00001", "1e999999999", "1e-999999999", "100e2147483647", "NaN")) {
            assertThat(limit.tidy(wrong)).as(wrong).isEmpty();
        }
    }

    private enum Way { SLOW, FAST }

    @Test
    void anOptionIsKeptUnlessItFollowsTodayOrOnlyChangesScreens() {
        var option = LogicOption.choice("x", Way.SLOW, "ACC_OPR_TRL");
        assertThat(option.isKept()).isTrue();
        assertThat(option.onScreen().isKept()).isFalse();
        var today = option.asOfToday().in("MX", Way.FAST);
        assertThat(today.isKept()).isFalse();
        assertThat(today.isScreenOnly()).isFalse();
        assertThat(today.initialIn("MX")).isEqualTo(Way.FAST);
        assertThat(today.programs()).isEqualTo(option.programs());
    }

    @Test
    void twoOptionsCannotHaveOneName() {
        var one = new ModuleLogic(List.of(LogicOption.number("same", "0", "0", "1")));
        assertThatThrownBy(() -> new LogicOptions(List.of(one, one), texts)).hasMessageContaining("same");
    }
}
