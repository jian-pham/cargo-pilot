package dev.cargopilot.platform.api;

import dev.cargopilot.common.error.CommonError;
import dev.cargopilot.common.error.FieldError;
import dev.cargopilot.common.error.Problem;
import dev.cargopilot.common.i18n.Languages;
import dev.cargopilot.common.i18n.Names;
import dev.cargopilot.common.mapping.TextCleaner;
import java.util.ArrayList;
import java.util.Collection;
import java.util.Comparator;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.TreeMap;
import java.util.function.BiFunction;
import java.util.function.Function;
import java.util.regex.Pattern;
import java.util.stream.IntStream;

/**
 * What one administrator set over the menu before, and the rules for changing it. The same for the standard and for a company: only
 * the menu before, the first letters of own codes, and the table where it is stored differ.
 */
public final class MenuLayer {
    /** Of the areas and groups that the system administrator adds. */
    public static final String STANDARD_PREFIX = "S_";
    /** Of those that a company adds, so that a later one of the product or the standard never takes their place. */
    public static final String COMPANY_PREFIX = "X_";
    private static final String OWN_CODE = "[A-Z0-9]{2,20}";

    private final MenuTree before;
    private final List<MenuValues> stored;
    private final String prefix;
    private final MenuTree tree;
    private final Languages languages;

    public MenuLayer(MenuTree before, Collection<MenuValues> stored, String prefix, Languages languages) {
        this.languages = languages;
        this.before = before;
        this.stored = List.copyOf(stored);
        this.prefix = prefix;
        this.tree = before.with(stored, prefix);
    }

    /** The menu with this layer. */
    public MenuTree tree() {
        return tree;
    }

    /** @param versions the version of what is stored for an entry, or null */
    public List<MenuEntry> entries(BiFunction<MenuKind, String, Integer> versions) {
        return tree.inOrder().stream().map(node -> entry(node, versions.apply(node.kind(), node.code()))).toList();
    }

    public MenuEntry entry(MenuKind kind, String code, Integer version) {
        return entry(existing(kind, code), version);
    }

    private MenuEntry entry(MenuNode node, Integer version) {
        var old = before.find(node.kind(), node.code());
        return new MenuEntry(node.kind(), node.code(), node.parentCode(), node.name(), node.names(), node.icon(), node.sortOrder(), tree.isHidden(node),
                old.isEmpty(), old.map(was -> changed(was, node, showsPrograms(node.kind()))).orElse(List.of()), tree.isNeeded(node), version, node.alias());
    }

    /** Only the standard says whether a program is in the menu. Nothing before it does, so there is nothing to go back to. */
    private boolean showsPrograms(MenuKind kind) {
        return kind == MenuKind.PROGRAM && prefix.equals(STANDARD_PREFIX);
    }

    private static List<String> changed(MenuNode was, MenuNode is, boolean ownHidden) {
        var names = new ArrayList<String>();
        add(names, "parentCode", MenuNode::parentCode, was, is);
        add(names, "name", MenuNode::name, was, is);
        add(names, "names", MenuNode::names, was, is);
        add(names, "icon", MenuNode::icon, was, is);
        add(names, "sortOrder", MenuNode::sortOrder, was, is);
        if (!ownHidden) {
            add(names, "hidden", MenuNode::hidden, was, is);
        }
        return names;
    }

    private static void add(List<String> names, String name, Function<MenuNode, Object> field, MenuNode was, MenuNode is) {
        if (!Objects.equals(field.apply(was), field.apply(is))) {
            names.add(name);
        }
    }

    /** What to store for this entry from now on. Empty when it no longer differs from the menu before. */
    public MenuValues changed(MenuKind kind, String code, MenuChange change) {
        var old = before.find(kind, code).orElse(null);
        var had = stored.stream().filter(value -> value.kind() == kind && value.code().equals(code)).findFirst().orElse(MenuValues.none(kind, code));
        if (tree.find(kind, code).isEmpty()) {
            requireNewCode(kind, code);
        }
        String name = name(change.name());
        var names = change.names() == null ? null
                : Names.checked("names", change.names(), tree.find(kind, code).map(MenuNode::names).orElse(Map.of()), languages);
        if (change.parentCode() != null && (kind == MenuKind.AREA || tree.find(kind.parent(), change.parentCode()).isEmpty())) {
            throw Problem.field("parentCode", FieldError.INVALID);
        }
        var wanted = new MenuValues(kind, code,
                kept(change.parentCode(), had.parentCode(), old, MenuNode::parentCode), kept(name, had.name(), old, MenuNode::name),
                names == null ? had.names() : differing(names, old), kept(change.icon(), had.icon(), old, MenuNode::icon),
                kept(change.sortOrder(), had.sortOrder(), old, MenuNode::sortOrder), kept(change.hidden(), had.hidden(), old, MenuNode::hidden));
        if (old == null) {
            require("parentCode", kind == MenuKind.AREA || wanted.parentCode() != null);
            require("name", wanted.name() != null);
            require("sortOrder", wanted.sortOrder() != null);
        }
        requireNeededStayInSight(wanted, Boolean.TRUE.equals(change.hidden()));
        return wanted;
    }

    /**
     * What to store for each row of a whole table, those that are added first and those that are deleted last, which have no values left.
     * Every row counts for those after it. One answer names every row that is wrong.
     *
     * @param versions the version of what is stored for an entry, or null
     */
    public List<MenuValues> changed(MenuChanges body, BiFunction<MenuKind, String, Integer> versions) {
        var wanted = new ArrayList<MenuValues>();
        var wrong = new ArrayList<FieldError>();
        var stale = new ArrayList<FieldError>();
        var seen = new HashSet<List<Object>>();
        var now = this;
        for (var list : List.of(body.added(), body.changed())) {
            boolean adds = list == body.added();
            for (int i = 0; i < list.size(); i++) {
                var row = list.get(i);
                String name = (adds ? "added[" : "changed[") + i + "]";
                if (tree.find(row.kind(), row.code()).isPresent() == adds || !seen.add(List.of(row.kind(), row.code()))) {
                    wrong.add(FieldError.of(name + ".code", adds ? FieldError.IN_USE : FieldError.INVALID));
                } else if (!Objects.equals(row.version(), versions.apply(row.kind(), row.code()))) {
                    stale.add(FieldError.of(name + ".version", FieldError.STALE));
                } else {
                    try {
                        var values = now.changed(row.kind(), row.code(), row.change());
                        wanted.add(values);
                        now = now.with(values);
                    } catch (Problem refused) {
                        wrong.addAll(refused.inRow(name, adds ? "code" : Boolean.TRUE.equals(row.hidden()) ? "hidden" : "parentCode"));
                    }
                }
            }
        }
        // A group before the area that holds it.
        var deleted = body.deleted();
        for (int i : IntStream.range(0, deleted.size()).boxed().sorted(Comparator.comparing((Integer at) -> deleted.get(at).kind()).reversed()).toList()) {
            var row = deleted.get(i);
            String name = "deleted[" + i + "]";
            if (tree.find(row.kind(), row.code()).isEmpty() || before.find(row.kind(), row.code()).isPresent() || !seen.add(List.of(row.kind(), row.code()))) {
                wrong.add(FieldError.of(name + ".code", FieldError.INVALID));
            } else if (!Objects.equals(row.version(), versions.apply(row.kind(), row.code()))) {
                stale.add(FieldError.of(name + ".version", FieldError.STALE));
            } else {
                try {
                    now.requireRemovable(row.kind(), row.code());
                    wanted.add(MenuValues.none(row.kind(), row.code()));
                    now = now.without(row.kind(), row.code());
                } catch (Problem refused) {
                    wrong.addAll(refused.inRow(name, "code"));
                }
            }
        }
        if (!wrong.isEmpty()) {
            throw Problem.fields(wrong);
        }
        if (!stale.isEmpty()) {
            throw Problem.stale(stale);
        }
        return wanted;
    }

    private MenuLayer with(MenuValues values) {
        return new MenuLayer(before, storedWith(values), prefix, languages);
    }

    private MenuLayer without(MenuKind kind, String code) {
        return new MenuLayer(before, storedWithout(kind, code), prefix, languages);
    }

    private List<MenuValues> storedWith(MenuValues values) {
        var layer = storedWithout(values.kind(), values.code());
        layer.add(values);
        return layer;
    }

    private List<MenuValues> storedWithout(MenuKind kind, String code) {
        var layer = new ArrayList<>(stored);
        layer.removeIf(value -> value.kind() == kind && value.code().equals(code));
        return layer;
    }

    /** The code of an entry that nobody has yet. A program is not made in the menu, but on the screen Programs. */
    private void requireNewCode(MenuKind kind, String code) {
        if (kind == MenuKind.PROGRAM) {
            throw Problem.notFound(kind.name(), code);
        }
        if (!code.matches(Pattern.quote(prefix) + OWN_CODE)) {
            throw Problem.field("code", "Pattern");
        }
    }

    public static String name(String text) {
        String clean = TextCleaner.clean(text);
        if (text != null && clean == null) {
            throw Problem.field("name", "NotBlank");
        }
        return clean;
    }

    /** Null when each is as in the layer before, which then goes on counting. */
    private static Map<String, String> differing(Map<String, String> names, MenuNode old) {
        var own = new TreeMap<>(names);
        if (old != null) {
            own.entrySet().removeIf(name -> name.getValue().equals(old.names().get(name.getKey())));
        }
        return own.isEmpty() ? null : own;
    }

    private static <T> T kept(T sent, T had, MenuNode old, Function<MenuNode, T> field) {
        if (sent == null) {
            return had;
        }
        return old != null && sent.equals(field.apply(old)) ? null : sent;
    }

    private static void require(String field, boolean there) {
        if (!there) {
            throw Problem.field(field, FieldError.MISSING);
        }
    }

    /** Also by hiding what holds them, and by moving them into something hidden. What was so before this change does not count. */
    private void requireNeededStayInSight(MenuValues wanted, boolean hides) {
        var after = before.with(storedWith(wanted), prefix);
        var hidden = after.neededButHidden();
        hidden.removeAll(tree.neededButHidden());
        if (!hidden.isEmpty() || hides && after.find(wanted.kind(), wanted.code()).filter(after::isNeeded).isPresent()) {
            throw Problem.of(CommonError.MENU_NEEDED, "this would hide a program that a company needs to manage itself, by " + wanted.kind() + " " + wanted.code());
        }
    }

    /** Refuses to take away an own entry that still holds something. Any other goes back to the menu before, which is always possible. */
    public void requireRemovable(MenuKind kind, String code) {
        var node = existing(kind, code);
        if (before.find(kind, code).isEmpty() && tree.holdsSomething(node)) {
            throw Problem.of(CommonError.MENU_NOT_EMPTY, kind + " " + code + " still holds something");
        }
    }

    /** What is left of an entry that goes back to the menu before. Empty when nothing is, as always for an own one. */
    public MenuValues reset(MenuKind kind, String code) {
        requireRemovable(kind, code);
        var hidden = showsPrograms(kind) ? stored.stream().filter(value -> value.kind() == kind && value.code().equals(code)).findFirst().map(MenuValues::hidden).orElse(null) : null;
        return new MenuValues(kind, code, null, null, null, null, null, hidden);
    }

    private MenuNode existing(MenuKind kind, String code) {
        return tree.find(kind, code).orElseThrow(() -> Problem.notFound(kind.name(), code));
    }
}
