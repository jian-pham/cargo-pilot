package dev.cargopilot.common.i18n;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import dev.cargopilot.common.i18n.config.ModuleMessageSource;
import java.util.List;
import java.util.Locale;
import org.junit.jupiter.api.Test;
import org.springframework.boot.context.properties.bind.Binder;
import org.springframework.boot.context.properties.source.ConfigurationPropertySources;
import org.springframework.boot.env.YamlPropertySourceLoader;
import org.springframework.core.io.ClassPathResource;

/** ADR 0029. The running application with a third language: platform/LanguageCallsTest. */
class LanguagesTest {
    private static final Language ENGLISH = new Language("en", "English");

    /** What the product has, not what the tests configure. */
    @Test
    void theProductHasEnglishAndVietnamese() throws Exception {
        var file = new YamlPropertySourceLoader().load("application", new ClassPathResource("application.yml"));
        var languages = new Binder(ConfigurationPropertySources.from(file)).bind("cargopilot.languages", Languages.class).get();
        assertThat(languages).isEqualTo(new Languages("en", List.of(ENGLISH, new Language("vi", "Tiếng Việt"))));
        assertThat(languages.of(Locale.of("vi", "VN")).code()).isEqualTo("vi");
        assertThat(languages.of(Locale.of("ja")).code()).isEqualTo("en");
        assertThat(new ModuleMessageSource(languages).getMessage("error.notFound", null, Locale.of("vi"))).isEqualTo("Bản ghi không tồn tại.");
    }

    @Test
    void aLanguageWithoutMessagesStopsTheStart() {
        var languages = new Languages("en", List.of(ENGLISH, new Language("ko", "한국어")));
        assertThatThrownBy(() -> new ModuleMessageSource(languages)).isInstanceOf(IllegalStateException.class).hasMessageContaining("has ko").hasMessageContaining("messages/ko");
    }

    @Test
    void aWrongListStopsTheStart() {
        assertThatThrownBy(() -> new Languages("vi", List.of(ENGLISH))).hasMessageContaining("default vi");
        assertThatThrownBy(() -> new Languages("en", null)).hasMessageContaining("default en");
        assertThatThrownBy(() -> new Languages("en", List.of(ENGLISH, ENGLISH))).hasMessageContaining("twice");
        assertThatThrownBy(() -> new Language("en-US", "English")).hasMessageContaining("two small letters");
        assertThatThrownBy(() -> new Language("en", " ")).hasMessageContaining("name");
    }
}
