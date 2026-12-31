package cargopilot.backend.common.error;

import static org.assertj.core.api.Assertions.assertThat;

import com.tngtech.archunit.core.importer.ClassFileImporter;
import com.tngtech.archunit.core.importer.ImportOption;
import java.util.Arrays;
import java.util.HashMap;
import java.util.Locale;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.ConfigDataApplicationContextInitializer;
import org.springframework.context.MessageSource;
import org.springframework.test.context.ContextConfiguration;
import org.springframework.test.context.junit.jupiter.SpringJUnitConfig;

/** Finds the codes of every module by itself. */
@SpringJUnitConfig
@ContextConfiguration(classes = ErrorTextsTest.Texts.class, initializers = ConfigDataApplicationContextInitializer.class)
class ErrorTextsTest {
    @org.springframework.context.annotation.Configuration
    @org.springframework.context.annotation.ComponentScan("cargopilot.backend.common.i18n")
    static class Texts {}

    @Autowired
    MessageSource messages;

    @Test
    void everyCodeIsUniqueAndHasATextInEveryLanguage() {
        var codes = new HashMap<String, ErrorCode>();
        new ClassFileImporter().withImportOption(new ImportOption.DoNotIncludeTests()).importPackages("cargopilot.backend").stream()
                .filter(type -> type.isEnum() && type.isAssignableTo(ErrorCode.class))
                .flatMap(type -> Arrays.stream(type.reflect().getEnumConstants()))
                .map(ErrorCode.class::cast)
                .forEach(error -> assertThat(codes.put(error.code(), error)).as(error.code()).isNull());
        assertThat(codes).containsKeys("notFound", "badCredentials");
        for (ErrorCode error : codes.values()) {
            assertThat(messages.getMessage(error.messageKey(), null, Locale.of("vi")))
                    .isNotEqualTo(messages.getMessage(error.messageKey(), null, Locale.ENGLISH));
        }
    }
}
