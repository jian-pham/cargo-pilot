package dev.cargopilot.platform.application.service.choice;

import static org.assertj.core.api.Assertions.assertThatThrownBy;

import dev.cargopilot.platform.domain.model.ChoiceListDeclarations;
import dev.cargopilot.platform.domain.model.ChoiceListDeclarations.ChoiceList;
import dev.cargopilot.platform.domain.model.ChoiceListKind;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;

/** What the running application cannot show. The rest: platform/ChoiceListsTest. */
class ChoiceListServiceImplTest {
    @Test
    void anOpenListWithoutAUseStopsTheStart() {
        var fields = Map.of("MDM_CMP_PTN", List.of("anything"));
        var declared = new ChoiceListDeclarations(Map.of("forgotten", new ChoiceList(ChoiceListKind.OPEN, fields)));
        assertThatThrownBy(() -> new ChoiceListServiceImpl(declared, null, null, null, List.of(), null, null, null, null))
                .isInstanceOf(IllegalStateException.class).hasMessageContaining("forgotten");
    }
}
