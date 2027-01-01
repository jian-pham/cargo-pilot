package cargopilot.backend.platform.application.service.option.util;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import cargopilot.backend.platform.adapter.out.yaml.SettingFiles;
import cargopilot.backend.platform.application.service.option.util.SettingResolver.Stored;
import cargopilot.backend.platform.domain.model.SettingDeclarations;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.core.io.ByteArrayResource;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

/** The levels of 02-design/settings.md. AC numbers: app-document/01-business/tenant-options.md. */
class SettingResolverTest {
    private static final String INVOICE = "ACC_OPR_INV";
    private static final String PAYMENT = "ACC_OPR_PAY";
    private static final String SIZE = "page-size";
    private static final String FILE = """
            blocks:
              list:
                page-size: { type: choice, choices: [20, 50, 100], default: 50, taste: true }
            places:
              ACC_OPR_INV: { uses: [list], values: { warn-twice: { type: boolean, default: true } }, popups: [picker], columns: { code: { fixed: true }, note: {} },
                             fields: { note: { optional: true }, total: { optional: true } } }
              ACC_OPR_PAY: { uses: [list] }
            popups:
              picker: { uses: [list], values: { start-text: { type: text, max: 5, default: "" } } }
            """;

    private static SettingDeclarations read(String text) throws IOException {
        return SettingFiles.read(new ByteArrayResource(text.getBytes(StandardCharsets.UTF_8)));
    }

    private static Stored company(String place, String name, Object value) {
        return new Stored(place, name, false, json(value), false);
    }

    private static Stored own(String place, String name, Object value) {
        return new Stored(place, name, true, json(value), false);
    }

    private static JsonNode json(Object value) {
        return JsonMapper.shared().valueToTree(value);
    }

    private static SettingResolver with(Stored... stored) throws IOException {
        return new SettingResolver(read(FILE), List.of(stored));
    }

    private static int size(SettingResolver settings, String screen) {
        return settings.ofScreen(screen).get(SIZE).asInt();
    }

    @Test
    void ac2WithoutAnyValueTheDefaultCounts() throws Exception {
        assertThat(with().ofScreen(INVOICE)).containsEntry(SIZE, json(50)).containsEntry("warn-twice", json(true));
        assertThat(with().ofScreen(PAYMENT)).containsOnlyKeys(SIZE);
    }

    @Test
    void ac11AScreenGoesBeforeTheGeneralLevel() throws Exception {
        var settings = with(company("GENERAL", SIZE, 20), company(INVOICE, SIZE, 100));
        assertThat(size(settings, INVOICE)).isEqualTo(100);
        assertThat(size(settings, PAYMENT)).isEqualTo(20);
    }

    @Test
    void ac12ScreensFollowTheirBlockExceptOneWithItsOwnValue() throws Exception {
        assertThat(size(with(company("GENERAL", SIZE, 20), company("block:list", SIZE, 100)), INVOICE)).isEqualTo(100);
        var settings = with(company("block:list", SIZE, 100), company(PAYMENT, SIZE, 20));
        assertThat(size(settings, INVOICE)).isEqualTo(100);
        assertThat(size(settings, PAYMENT)).isEqualTo(20);
    }

    @Test
    void ac13APopupFollowsTheScreenThatOpenedIt() throws Exception {
        assertThat(with(company("GENERAL", SIZE, 20), company(INVOICE, SIZE, 100)).ofPopup(INVOICE, "picker"))
                .containsEntry(SIZE, json(100)).containsEntry("warn-twice", json(true)).containsEntry("start-text", json(""));
        // Its own value counts wherever it opens, and one for this screen goes before that.
        var popup = company("popup:picker", SIZE, 20);
        assertThat(with(company(INVOICE, SIZE, 100), popup).ofPopup(INVOICE, "picker")).containsEntry(SIZE, json(20));
        assertThat(with(popup, company(INVOICE + "/popup:picker", SIZE, 50)).ofPopup(INVOICE, "picker")).containsEntry(SIZE, json(50));
    }

    @Test
    void aUserGoesBeforeTheCompanyAtOnePlaceOnly() throws Exception {
        assertThat(size(with(own(INVOICE, SIZE, 20), company(INVOICE, SIZE, 100)), INVOICE)).isEqualTo(20);
        assertThat(size(with(own("GENERAL", SIZE, 20), company(INVOICE, SIZE, 100)), INVOICE)).isEqualTo(100);
        // Not a matter of taste, so whatever stands there does not count.
        assertThat(with(own(INVOICE, "warn-twice", false)).ofScreen(INVOICE)).containsEntry("warn-twice", json(true));
        assertThat(size(with(own(INVOICE, SIZE, 20), new Stored("GENERAL", SIZE, false, json(100), true)), INVOICE)).as("locked").isEqualTo(100);
    }

    @Test
    void aValueThatIsNotAllowedAnyMoreIsPassedOver() throws Exception {
        assertThat(size(with(company(INVOICE, SIZE, 70), company("GENERAL", SIZE, 20)), INVOICE)).isEqualTo(20);
        assertThat(with(company("popup:picker", "start-text", "too long")).ofPopup(INVOICE, "picker")).containsEntry("start-text", json(""));
    }

    @Test
    void aFieldBelongsToItsScreenAndNotToAPopupOfIt() throws Exception {
        var settings = with(company(INVOICE, "field.note.use", "required"));
        assertThat(settings.ofScreen(INVOICE)).containsEntry("field.note.use", json("required"));
        assertThat(settings.ofPopup(INVOICE, "picker")).doesNotContainKey("field.note.use");
        assertThat(with().ofScreen(INVOICE)).containsEntry("field.note.use", json("optional"));
    }

    @Test
    void columnsAreThoseOfTheUserThenOfTheCompanyAndNeverMixed() throws Exception {
        var own = own(INVOICE, "columns", List.of(Map.of("name", "note")));
        var company = company(INVOICE, "columns", List.of(Map.of("name", "code")));
        assertThat(with().columns(INVOICE)).isEmpty();
        assertThat(with(company).columns(INVOICE)).contains(company);
        assertThat(with(company, own).columns(INVOICE)).contains(own);
        var locked = new Stored(INVOICE, "columns", false, company.value(), true);
        assertThat(with(locked, own).columns(INVOICE)).contains(locked);
        assertThat(with(locked, own).columnsLocked(INVOICE)).isTrue();
        assertThat(with(own).columnsLocked(PAYMENT)).isFalse();
        // Something else than a list cannot lock anything.
        assertThat(with(new Stored(INVOICE, "columns", false, json("x"), true), own).columns(INVOICE)).contains(own);
    }

    @Test
    void aNameCountsInItsLanguageAndForAFieldOrColumnThatIsDeclared() throws Exception {
        var settings = with(company(INVOICE, "label.note", Map.of("en", "Remark", "vi", "Ghi chu")), company(INVOICE, "label.total", Map.of("vi", "Tong")),
                company(INVOICE, "label.code", Map.of("en", "a<b")), company(INVOICE, "label.gone", Map.of("en", "x")), own(INVOICE, "label.code", Map.of("en", "mine")));
        assertThat(settings.labels(INVOICE, Locale.ENGLISH)).containsExactly(Map.entry("note", "Remark"));
        assertThat(settings.labels(INVOICE, Locale.of("vi"))).containsExactly(Map.entry("note", "Ghi chu"), Map.entry("total", "Tong"));
        assertThat(settings.labels(INVOICE, Locale.JAPANESE)).isEmpty();
        assertThat(settings.labels(PAYMENT, Locale.ENGLISH)).isEmpty();
        assertThat(settings.ofScreen(INVOICE)).doesNotContainKeys("label.note", "columns");
    }

    @Test
    void whatCanBeSetHasColumnsAndNamesLast() throws Exception {
        assertThat(read(FILE).places().get(INVOICE).settable().keySet())
                .containsExactly("warn-twice", "field.note.use", "field.total.use", "columns", "label.code", "label.note", "label.total");
        assertThat(read(FILE).places().get(PAYMENT).settable()).isEmpty();
    }

    @Test
    void everyPlaceThatCountsIsAskedFor() throws Exception {
        assertThat(SettingResolver.placesOf(read(FILE), INVOICE))
                .containsExactlyInAnyOrder(INVOICE, "GENERAL", "block:list", "popup:picker", INVOICE + "/popup:picker");
    }

    @Test
    void aMistakeInAFileIsRefused() {
        assertThatThrownBy(() -> read("places: { A: { uses: [nothing] } }")).hasMessageContaining("unknown block");
        assertThatThrownBy(() -> read("places: { A: { popups: [nothing] } }")).hasMessageContaining("unknown popup");
        assertThatThrownBy(() -> read("places: { A: { values: { x: { type: number, max: 5, default: 9 } } } }")).hasMessageContaining("own default");
        assertThatThrownBy(() -> read("places: { A: { values: { x: { type: boolean } } } }")).hasMessageContaining("needs a type and a default");
        assertThatThrownBy(() -> read("places: { A: { values: { x: { type: choice, default: 1 } } } }")).hasMessageContaining("needs choices");
        assertThatThrownBy(() -> read("places: { A: { values: { x: { type: text, default: a } } }, B: { values: { x: { type: text, default: a } } } }"))
                .hasMessageContaining("declared twice");
        assertThatThrownBy(() -> read("places: { A: { fields: { x: {} } } }")).hasMessageContaining("nothing to set");
        assertThatThrownBy(() -> read("places: { A: { values: { x: { type: columns, default: [] } } } }")).hasMessageContaining("own default");
        assertThatThrownBy(() -> read("places: { A: { colums: {} } }")).hasMessageContaining("colums");
    }
}
