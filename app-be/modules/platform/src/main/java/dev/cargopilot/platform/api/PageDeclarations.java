package dev.cargopilot.platform.api;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.springframework.core.io.Resource;
import org.springframework.core.io.support.PathMatchingResourcePatternResolver;
import org.yaml.snakeyaml.LoaderOptions;
import org.yaml.snakeyaml.Yaml;
import org.yaml.snakeyaml.constructor.SafeConstructor;
import tools.jackson.databind.DeserializationFeature;
import tools.jackson.databind.json.JsonMapper;

/** Every page with buttons, as the modules declare them in page-buttons/{module}.yml. A mistake in a file stops the start. */
public class PageDeclarations {
    private static final String FILES = "classpath*:page-buttons/*.yml";
    private static final JsonMapper JSON = JsonMapper.builder().enable(DeserializationFeature.FAIL_ON_UNKNOWN_PROPERTIES).build();

    private final Map<String, PageDeclaration> pages = new LinkedHashMap<>();

    private record Part(List<PageDeclaration> pages) {}

    public PageDeclarations(List<PageDeclaration> all) {
        for (var page : all) {
            must(pages.put(page.code(), page) == null, page.code() + " is there twice");
            for (var function : page.functions()) {
                must(page.places().containsAll(function.places()), page.code() + " does not draw buttons where " + function.name() + " can stand");
            }
            for (var button : page.buttons()) {
                must(page.function(button.function()).filter(function -> function.places().contains(button.place())).isPresent(), page.code() + " has a wrong button " + button.id());
            }
        }
    }

    public static PageDeclarations load() {
        try {
            var all = new ArrayList<PageDeclaration>();
            for (Resource file : new PathMatchingResourcePatternResolver().getResources(FILES)) {
                try (var text = file.getInputStream()) {
                    all.addAll(JSON.convertValue(new Yaml(new SafeConstructor(new LoaderOptions())).load(text), Part.class).pages());
                }
            }
            return new PageDeclarations(all);
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }

    /** By the code that is shown, because that is how the page of a program is found. */
    public PageDeclaration of(String code) {
        return pages.getOrDefault(code, PageDeclaration.none(code));
    }

    private static void must(boolean right, String otherwise) {
        if (!right) {
            throw new IllegalStateException("page-buttons files are wrong: " + otherwise);
        }
    }
}
