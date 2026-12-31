package cargopilot.backend.gateway.adapter.web;

import jakarta.servlet.http.HttpServletRequest;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.text.MessageFormat;
import java.util.Collections;
import java.util.HashMap;
import java.util.Map;
import java.util.Properties;
import org.springframework.core.io.support.EncodedResource;
import org.springframework.core.io.support.PathMatchingResourcePatternResolver;
import org.springframework.core.io.support.PropertiesLoaderUtils;
import org.springframework.stereotype.Component;

/** The texts of refusals. The files are those of common, which the build copies in, so they are written once. Each language with a file counts. */
@Component
class RefusalTexts {
    private static final String DEFAULT = "en";

    private final Map<String, Properties> texts = new HashMap<>();

    RefusalTexts() throws IOException {
        for (var file : new PathMatchingResourcePatternResolver().getResources("classpath*:messages/*/common.properties")) {
            String[] path = file.getURL().getPath().split("/");
            texts.put(path[path.length - 2], PropertiesLoaderUtils.loadProperties(new EncodedResource(file, StandardCharsets.UTF_8)));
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
