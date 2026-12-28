package dev.cargopilot.platform.adapter.out.yaml;

import dev.cargopilot.platform.api.PageDeclaration;
import dev.cargopilot.platform.api.PageDeclarations;
import dev.cargopilot.platform.application.port.out.DeclarationSource;
import dev.cargopilot.platform.domain.model.ChoiceListDeclarations;
import dev.cargopilot.platform.domain.model.SettingDeclarations;
import java.util.List;
import org.springframework.stereotype.Component;
import tools.jackson.databind.DeserializationFeature;
import tools.jackson.databind.json.JsonMapper;

/** The files that the modules bring among their resources. */
@Component
class YamlDeclarations implements DeclarationSource {
    private static final String PAGES = "classpath*:page-buttons/*.yml";
    private static final JsonMapper JSON = JsonMapper.builder().enable(DeserializationFeature.FAIL_ON_UNKNOWN_PROPERTIES).build();

    private record Pages(List<PageDeclaration> pages) {}

    @Override
    public SettingDeclarations settings() {
        return SettingFiles.read(YamlFiles.find(SettingFiles.FILES));
    }

    @Override
    public ChoiceListDeclarations choiceLists() {
        return ChoiceListFiles.read(YamlFiles.find(ChoiceListFiles.FILES));
    }

    @Override
    public PageDeclarations pages() {
        return new PageDeclarations(YamlFiles.read(JSON, Pages.class, YamlFiles.find(PAGES)).stream().flatMap(file -> file.pages().stream()).toList());
    }
}
