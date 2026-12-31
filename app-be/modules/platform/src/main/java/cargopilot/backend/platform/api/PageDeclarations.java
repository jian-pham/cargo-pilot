package cargopilot.backend.platform.api;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/** Every page with buttons, as the modules declare them in page-buttons/{module}.yml. A mistake in a file stops the start. */
public class PageDeclarations {
    private final Map<String, PageDeclaration> pages = new LinkedHashMap<>();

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
