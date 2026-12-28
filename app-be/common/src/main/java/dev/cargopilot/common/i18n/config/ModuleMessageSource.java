package dev.cargopilot.common.i18n.config;

import dev.cargopilot.common.i18n.Language;
import dev.cargopilot.common.i18n.Languages;
import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.charset.StandardCharsets;
import java.text.MessageFormat;
import java.util.HashMap;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.TreeSet;
import org.springframework.context.support.AbstractMessageSource;
import org.springframework.core.io.support.EncodedResource;
import org.springframework.core.io.support.PathMatchingResourcePatternResolver;
import org.springframework.core.io.support.PropertiesLoaderUtils;

/**
 * The texts of every module, from messages/{language}/{module}.properties. Spring's own source would want the
 * language in the file name and each file listed by hand; here a module only adds its files.
 */
public class ModuleMessageSource extends AbstractMessageSource {
    private final Languages languages;
    private final Map<Language, Map<String, String>> texts = new HashMap<>();

    public ModuleMessageSource(Languages languages) {
        this.languages = languages;
        // Every text goes through MessageFormat, with or without values, so a quote is always written twice.
        setAlwaysUseMessageFormat(true);
        for (Language language : languages.supported()) {
            texts.put(language, read(language));
        }
        var expected = texts.get(languages.defaultLanguage()).keySet();
        texts.forEach((language, found) -> {
            if (!found.keySet().equals(expected)) {
                throw new IllegalStateException("messages in " + language.code() + " and " + languages.defaultCode()
                        + " differ: " + difference(found.keySet(), expected));
            }
        });
    }

    private static Map<String, String> read(Language language) {
        var all = new HashMap<String, String>();
        try {
            for (var file : new PathMatchingResourcePatternResolver().getResources("classpath*:messages/" + language.code() + "/*.properties")) {
                PropertiesLoaderUtils.loadProperties(new EncodedResource(file, StandardCharsets.UTF_8)).forEach((key, text) -> {
                    if (all.put((String) key, (String) text) != null) {
                        throw new IllegalStateException("message " + key + " is written twice in " + language.code());
                    }
                });
            }
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
        if (all.isEmpty()) {
            throw new IllegalStateException("cargopilot.languages has " + language.code() + " (" + language.name() + "), but no module has messages/" + language.code() + "/*.properties");
        }
        return all;
    }

    private static Set<String> difference(Set<String> one, Set<String> other) {
        var either = new TreeSet<>(one);
        either.addAll(other);
        either.removeIf(key -> one.contains(key) && other.contains(key));
        return either;
    }

    @Override
    protected MessageFormat resolveCode(String code, Locale locale) {
        String text = texts.get(languages.of(locale)).get(code);
        return text == null ? null : new MessageFormat(text, locale);
    }
}
