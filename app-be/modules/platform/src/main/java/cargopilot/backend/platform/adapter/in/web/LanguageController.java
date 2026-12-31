package cargopilot.backend.platform.adapter.in.web;

import cargopilot.backend.common.i18n.Languages;
import cargopilot.backend.common.web.Envelope;
import cargopilot.backend.platform.application.dto.menu.LanguageResponse;
import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

/** For both sites, and before anybody signed in: the language is chosen on the sign-in page too. The same for every company. */
@RestController
class LanguageController {
    private final List<LanguageResponse> all;

    LanguageController(Languages languages) {
        this.all = languages.supported().stream()
                .map(language -> new LanguageResponse(language.code(), language.name(), language.code().equals(languages.defaultCode()))).toList();
    }

    @GetMapping("/api/languages")
    Envelope<List<LanguageResponse>> list() {
        return Envelope.of(all);
    }
}
