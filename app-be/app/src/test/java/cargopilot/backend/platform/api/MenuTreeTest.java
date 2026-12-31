package cargopilot.backend.platform.api;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import cargopilot.backend.common.error.Problem;
import cargopilot.backend.common.i18n.Language;
import cargopilot.backend.common.i18n.Languages;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.stream.Collectors;
import org.junit.jupiter.api.Test;

/** The merge of the layers and the rules for changing one. AC and rule numbers: app-document/01-business/menu-and-programs.md. */
class MenuTreeTest {
    private static final String STANDARD = MenuLayer.STANDARD_PREFIX;
    private static final String COMPANY = MenuLayer.COMPANY_PREFIX;
    private static final Languages LANGUAGES = new Languages("en", List.of(new Language("en", "English"), new Language("vi", "Tiếng Việt"), new Language("ja", "日本語")));

    /** OCE holds OCE_JOB with two programs and OCE_BIL with one, ADM holds what a company needs. */
    private static final MenuTree PRODUCT = MenuTree.of(List.of(
            node(MenuKind.AREA, "OCE", null, 10), node(MenuKind.AREA, "ADM", null, 20),
            node(MenuKind.GROUP, "OCE_JOB", "OCE", 10), node(MenuKind.GROUP, "OCE_BIL", "OCE", 20), node(MenuKind.GROUP, "ADM_ORG", "ADM", 10),
            node(MenuKind.PROGRAM, "OCE_JOB_ONE", "OCE_JOB", 10), node(MenuKind.PROGRAM, "OCE_JOB_TWO", "OCE_JOB", 20),
            node(MenuKind.PROGRAM, "OCE_BIL_INV", "OCE_BIL", 10), node(MenuKind.PROGRAM, "ADM_ORG_USR", "ADM_ORG", 10)));

    private static MenuNode node(MenuKind kind, String code, String parent, int order) {
        return new MenuNode(kind, code, parent, code + " en", Map.of("vi", code + " vi"), null, order, false);
    }

    private static MenuValues values(MenuKind kind, String code, String parent, String nameEn, Integer order, Boolean hidden) {
        return new MenuValues(kind, code, parent, nameEn, nameEn == null ? null : Map.of("vi", nameEn + " vi"), null, order, hidden);
    }

    private static MenuChange change(String parent, String nameEn, String nameVi, Integer order, Boolean hidden) {
        return new MenuChange(parent, nameEn, nameVi == null ? null : Map.of("vi", nameVi), null, order, hidden, null);
    }

    private static String shown(MenuTree tree) {
        return tree.inOrder().stream().map(MenuNode::code).collect(Collectors.joining(" "));
    }

    private static void refused(String reason, Runnable change) {
        assertThatThrownBy(change::run).isInstanceOf(Problem.class).hasMessageContaining(reason);
    }

    private static void refusedField(String field, Runnable change) {
        assertThatThrownBy(change::run).isInstanceOf(Problem.class).hasMessageStartingWith(field + " ");
    }

    @Test
    void withoutChangesTheMenuIsThatOfTheProduct() {
        assertThat(shown(PRODUCT.with(List.of(), STANDARD).with(List.of(), COMPANY)))
                .isEqualTo("OCE OCE_JOB OCE_JOB_ONE OCE_JOB_TWO OCE_BIL OCE_BIL_INV ADM ADM_ORG ADM_ORG_USR");
    }

    @Test
    void ac2EachFieldComesFromTheLastLayerThatSaysSomething() {
        var standard = PRODUCT.with(List.of(values(MenuKind.GROUP, "OCE_JOB", null, "Jobs", 30, null), values(MenuKind.GROUP, "OCE_BIL", null, "Bills", null, null)), STANDARD);
        var own = standard.with(List.of(values(MenuKind.GROUP, "OCE_JOB", null, "Our jobs", null, null)), COMPANY);
        assertThat(own.find(MenuKind.GROUP, "OCE_JOB")).map(MenuNode::name).hasValue("Our jobs");
        assertThat(own.find(MenuKind.GROUP, "OCE_JOB")).map(MenuNode::sortOrder).hasValue(30);
        assertThat(own.find(MenuKind.GROUP, "OCE_BIL")).map(MenuNode::name).hasValue("Bills");
        assertThat(shown(own)).startsWith("OCE OCE_BIL OCE_BIL_INV OCE_JOB OCE_JOB_ONE");
    }

    /** Each language follows the layer before until this layer has a name in it, and one that nobody wrote reads the main name. */
    @Test
    void ac10NamesAreKeptByLanguage() {
        var layer = new MenuLayer(PRODUCT, List.of(), COMPANY, LANGUAGES);
        var wanted = layer.changed(MenuKind.GROUP, "OCE_JOB", new MenuChange(null, null, Map.of("vi", "OCE_JOB vi", "ja", " Shigoto "), null, null, null, null));
        assertThat(wanted.names()).isEqualTo(Map.of("ja", "Shigoto"));
        var group = PRODUCT.with(List.of(wanted), COMPANY).find(MenuKind.GROUP, "OCE_JOB").orElseThrow();
        assertThat(group.names()).isEqualTo(Map.of("vi", "OCE_JOB vi", "ja", "Shigoto"));
        assertThat(group.nameIn(Locale.of("vi", "VN"))).isEqualTo("OCE_JOB vi");
        assertThat(group.nameIn(Locale.ENGLISH)).isEqualTo("OCE_JOB en");
        assertThat(new MenuNode(MenuKind.AREA, "A", null, "Main", Map.of(), null, 1, false).nameIn(Locale.of("vi"))).isEqualTo("Main");

        var own = new MenuLayer(PRODUCT, List.of(wanted), COMPANY, LANGUAGES);
        assertThat(own.changed(MenuKind.GROUP, "OCE_JOB", new MenuChange(null, null, Map.of(), null, null, null, null)).isEmpty()).isTrue();
        for (var names : List.of(Map.of("vi", " "), Map.of("Vietnamese", "x"), Map.of("ko", "x"), Map.of("vi", "x".repeat(101)))) {
            refusedField("names", () -> layer.changed(MenuKind.GROUP, "OCE_JOB", new MenuChange(null, null, names, null, null, null, null)));
        }
    }

    @Test
    void anOwnGroupTakesProgramsOfAnyArea() {
        var own = PRODUCT.with(List.of(values(MenuKind.AREA, "X_DESK", null, "Desk", 5, null), values(MenuKind.GROUP, "X_DAILY", "X_DESK", "Daily", 1, null),
                values(MenuKind.PROGRAM, "OCE_BIL_INV", "X_DAILY", null, null, null), values(MenuKind.PROGRAM, "ADM_ORG_USR", "X_DAILY", null, 5, null)), COMPANY);
        assertThat(shown(own)).isEqualTo("X_DESK X_DAILY ADM_ORG_USR OCE_BIL_INV OCE OCE_JOB OCE_JOB_ONE OCE_JOB_TWO OCE_BIL ADM ADM_ORG");
    }

    /** The system administrator deletes an entry that companies had used: each program still has a place, and nothing fails. */
    @Test
    void whatStoodInADeletedEntryGoesBackToItsPlace() {
        var withDesk = PRODUCT.with(List.of(values(MenuKind.AREA, "S_DESK", null, "Desk", 5, null), values(MenuKind.GROUP, "S_DAILY", "S_DESK", "Daily", 1, null)), STANDARD);
        var own = List.of(values(MenuKind.PROGRAM, "OCE_BIL_INV", "S_DAILY", null, null, null), values(MenuKind.GROUP, "OCE_JOB", "S_DESK", null, null, null),
                values(MenuKind.GROUP, "X_MINE", "S_DESK", "Mine", 90, null), values(MenuKind.PROGRAM, "OCE_JOB_ONE", "X_MINE", null, null, null),
                values(MenuKind.GROUP, "S_DAILY", null, "Our daily", null, true));
        assertThat(shown(withDesk.with(own, COMPANY))).startsWith("S_DESK S_DAILY OCE_BIL_INV OCE_JOB OCE_JOB_TWO X_MINE OCE_JOB_ONE");
        var after = PRODUCT.with(own, COMPANY);
        assertThat(shown(after)).isEqualTo("OCE OCE_JOB OCE_JOB_TWO OCE_BIL OCE_BIL_INV X_MINE OCE_JOB_ONE ADM ADM_ORG ADM_ORG_USR");
        // An empty menu before it is no failure either.
        assertThat(shown(MenuTree.of(List.of()).with(own, COMPANY))).isEmpty();
    }

    @Test
    void rowsThatMakeNoSenseChangeNothing() {
        var odd = List.of(values(MenuKind.PROGRAM, "NOPE", "OCE_JOB", "x", 1, null), values(MenuKind.GROUP, "OCE_NEW", "OCE", "x", 1, null),
                values(MenuKind.GROUP, "X_NONAME", "OCE", null, 1, null), values(MenuKind.PROGRAM, "OCE_JOB_ONE", "OCE", null, null, null));
        assertThat(shown(PRODUCT.with(odd, COMPANY))).isEqualTo(shown(PRODUCT));
    }

    @Test
    void ac3HiddenIsKeptApartAndCountsForWhatStandsBelow() {
        var tree = PRODUCT.with(List.of(values(MenuKind.AREA, "OCE", null, null, null, true)), STANDARD);
        var program = tree.find(MenuKind.PROGRAM, "OCE_JOB_ONE").orElseThrow();
        assertThat(tree.isHidden(program)).isFalse();
        assertThat(tree.isOutOfSight(program)).isTrue();
        // A company shows again what the standard hides.
        assertThat(tree.with(List.of(values(MenuKind.AREA, "OCE", null, null, null, false)), COMPANY).isOutOfSight(program)).isFalse();
    }

    /** Rule 8, also against rows that no call could have stored. */
    @Test
    void whatACompanyNeedsIsNeverOutOfSight() {
        var hidden = PRODUCT.with(List.of(values(MenuKind.AREA, "ADM", null, null, null, true), values(MenuKind.PROGRAM, "ADM_ORG_USR", null, null, null, true)), COMPANY);
        assertThat(hidden.isOutOfSight(hidden.find(MenuKind.PROGRAM, "ADM_ORG_USR").orElseThrow())).isFalse();

        var layer = new MenuLayer(PRODUCT, List.of(values(MenuKind.GROUP, "OCE_JOB", null, null, null, true)), COMPANY, LANGUAGES);
        refused("this would hide a program that a company needs", () -> layer.changed(MenuKind.PROGRAM, "ADM_ORG_USR", change(null, null, null, null, true)));
        refused("this would hide a program that a company needs", () -> layer.changed(MenuKind.GROUP, "ADM_ORG", change(null, null, null, null, true)));
        refused("this would hide a program that a company needs", () -> layer.changed(MenuKind.AREA, "ADM", change(null, null, null, null, true)));
        refused("this would hide a program that a company needs", () -> layer.changed(MenuKind.PROGRAM, "ADM_ORG_USR", change("OCE_JOB", null, null, null, null)));
        assertThat(layer.changed(MenuKind.PROGRAM, "ADM_ORG_USR", change("OCE_BIL", null, null, null, null)).parentCode()).isEqualTo("OCE_BIL");
        // It moved away, so its old group may go.
        var moved = new MenuLayer(PRODUCT, List.of(values(MenuKind.PROGRAM, "ADM_ORG_USR", "OCE_BIL", null, null, null)), COMPANY, LANGUAGES);
        assertThat(moved.changed(MenuKind.GROUP, "ADM_ORG", change(null, null, null, null, true)).hidden()).isTrue();
        refused("this would hide a program that a company needs", () -> moved.changed(MenuKind.GROUP, "OCE_BIL", change(null, null, null, null, true)));
    }

    @Test
    void onlyWhatIsSentChangesAndOnlyWhatDiffersIsStored() {
        var stored = values(MenuKind.GROUP, "OCE_JOB", null, "Jobs", null, true);
        var layer = new MenuLayer(PRODUCT, List.of(stored), COMPANY, LANGUAGES);
        assertThat(layer.changed(MenuKind.GROUP, "OCE_JOB", change(null, null, null, 70, null)))
                .isEqualTo(new MenuValues(MenuKind.GROUP, "OCE_JOB", null, "Jobs", Map.of("vi", "Jobs vi"), null, 70, true));
        // As the layer before: the own value goes.
        assertThat(layer.changed(MenuKind.GROUP, "OCE_JOB", change("OCE", "OCE_JOB en", null, 10, false)))
                .isEqualTo(new MenuValues(MenuKind.GROUP, "OCE_JOB", null, null, Map.of("vi", "Jobs vi"), null, null, null));
        assertThat(layer.changed(MenuKind.GROUP, "OCE_JOB", change(null, " OCE_JOB en ", "OCE_JOB vi", null, false)).isEmpty()).isTrue();
        assertThat(layer.entry(MenuKind.GROUP, "OCE_JOB", 3))
                .isEqualTo(new MenuEntry(MenuKind.GROUP, "OCE_JOB", "OCE", "Jobs", Map.of("vi", "Jobs vi"), null, 10, true, false, List.of("name", "names", "hidden"), false, 3, null));
    }

    @Test
    void aNewEntryNeedsACodeOfItsLayerAndAllValues() {
        var layer = new MenuLayer(PRODUCT, List.of(), COMPANY, LANGUAGES);
        var full = change("OCE", "New", "Moi", 5, null);
        assertThat(layer.changed(MenuKind.GROUP, "X_NEW", full)).isEqualTo(new MenuValues(MenuKind.GROUP, "X_NEW", "OCE", "New", Map.of("vi", "Moi"), null, 5, null));
        for (String code : new String[] {"NEW", "S_NEW", "X_new", "X_", "OCE_NEW"}) {
            refusedField("code", () -> layer.changed(MenuKind.GROUP, code, full));
        }
        refused("does not exist", () -> layer.changed(MenuKind.PROGRAM, "X_NEW", full));
        refusedField("parentCode", () -> layer.changed(MenuKind.GROUP, "X_NEW", change(null, "New", "Moi", 5, null)));
        refusedField("name", () -> layer.changed(MenuKind.GROUP, "X_NEW", change("OCE", null, "Moi", 5, null)));
        refusedField("sortOrder", () -> layer.changed(MenuKind.GROUP, "X_NEW", change("OCE", "New", "Moi", null, null)));
        assertThat(layer.changed(MenuKind.AREA, "X_NEW", change(null, "New", "Moi", 5, null)).parentCode()).isNull();
    }

    @Test
    void aMoveGoesOneLevelUpAndNowhereElse() {
        var layer = new MenuLayer(PRODUCT, List.of(), COMPANY, LANGUAGES);
        refusedField("parentCode", () -> layer.changed(MenuKind.PROGRAM, "OCE_JOB_ONE", change("OCE", null, null, null, null)));
        refusedField("parentCode", () -> layer.changed(MenuKind.PROGRAM, "OCE_JOB_ONE", change("X_GONE", null, null, null, null)));
        refusedField("parentCode", () -> layer.changed(MenuKind.GROUP, "OCE_JOB", change("OCE_JOB", null, null, null, null)));
        refusedField("parentCode", () -> layer.changed(MenuKind.AREA, "OCE", change("ADM", null, null, null, null)));
        refusedField("name", () -> layer.changed(MenuKind.AREA, "OCE", change(null, "  ", null, null, null)));
    }

    @Test
    void ac30EveryLevelMayHaveAnIcon() {
        var layer = new MenuLayer(PRODUCT, List.of(), COMPANY, LANGUAGES);
        for (var one : List.of(List.of(MenuKind.AREA, "OCE"), List.of(MenuKind.GROUP, "OCE_JOB"), List.of(MenuKind.PROGRAM, "OCE_JOB_ONE"))) {
            assertThat(layer.changed((MenuKind) one.get(0), (String) one.get(1), new MenuChange(null, null, null, "ship", null, null, null)).icon()).isEqualTo("ship");
        }
    }

    /** Going back to the product does not take a program out of the menu of every company. */
    @Test
    void ac27OnlyTheStandardSaysThatAProgramIsShown() {
        var stored = List.of(new MenuValues(MenuKind.PROGRAM, "OCE_JOB_ONE", null, "Mine", null, null, null, false));
        assertThat(new MenuLayer(PRODUCT, stored, MenuLayer.STANDARD_PREFIX, LANGUAGES).reset(MenuKind.PROGRAM, "OCE_JOB_ONE"))
                .isEqualTo(new MenuValues(MenuKind.PROGRAM, "OCE_JOB_ONE", null, null, null, null, null, false));
        assertThat(new MenuLayer(PRODUCT, stored, COMPANY, LANGUAGES).reset(MenuKind.PROGRAM, "OCE_JOB_ONE").isEmpty()).isTrue();
    }

    @Test
    void ac5AnOwnEntryIsDeletedOnlyWhenItIsEmpty() {
        var layer = new MenuLayer(PRODUCT, List.of(values(MenuKind.GROUP, "X_FULL", "OCE", "Full", 1, null), values(MenuKind.GROUP, "X_EMPTY", "OCE", "Empty", 2, null),
                values(MenuKind.PROGRAM, "OCE_JOB_ONE", "X_FULL", null, null, null)), COMPANY, LANGUAGES);
        refused("still holds something", () -> layer.requireRemovable(MenuKind.GROUP, "X_FULL"));
        layer.requireRemovable(MenuKind.GROUP, "X_EMPTY");
        // Back to the standard, which is no deletion.
        layer.requireRemovable(MenuKind.GROUP, "OCE_JOB");
        refused("does not exist", () -> layer.requireRemovable(MenuKind.GROUP, "X_NONE"));
    }
}
