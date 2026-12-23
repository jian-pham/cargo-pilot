package dev.cargopilot.gateway;

import jakarta.servlet.http.HttpServletRequest;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.text.MessageFormat;
import java.util.Collections;
import java.util.HashMap;
import java.util.Map;
import java.util.Properties;
import org.springframework.core.io.ClassPathResource;
import org.springframework.core.io.support.EncodedResource;
import org.springframework.core.io.support.PropertiesLoaderUtils;
import org.springframework.stereotype.Component;

/** The texts of refusals. The files are those of common, which the build copies in, so they are written once. */
@Component
class RefusalTexts {
    private static final String DEFAULT = "en";

    private final Map<String, Properties> texts = new HashMap<>();

    RefusalTexts() throws IOException {
        for (String language : new String[] {DEFAULT, "vi"}) {
            var file = new ClassPathResource("messages/" + language + "/common.properties");
            texts.put(language, PropertiesLoaderUtils.loadProperties(new EncodedResource(file, StandardCharsets.UTF_8)));
        }
    }

    /** In the first language of the caller that we have. */
    String of(HttpServletRequest request, String code) {
        String language = Collections.list(request.getLocales()).stream().map(l -> l.getLanguage()).filter(texts::containsKey).findFirst().orElse(DEFAULT);
        String text = texts.get(language).getProperty("error." + code);
        if (text == null) {
            throw new IllegalArgumentException("no text for " + code);
        }
        return new MessageFormat(text).format(new Object[0]);
    }
}
