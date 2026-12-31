package cargopilot.backend.platform.api;

import cargopilot.backend.platform.api.MenuTree.Key;
import java.util.Collection;
import java.util.Collections;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Optional;
import java.util.TreeMap;

/** Puts one layer over the entries of a menu. What names an entry that is gone does not count. */
final class MenuMerge {
    private final Map<Key, MenuNode> before;
    private final Map<Key, MenuNode> result;
    private final String firstArea;
    private final String ownPrefix;

    /**
     * @param firstArea the code of the first area of the menu before, null when it has none
     * @param ownPrefix how the codes of areas and groups that this layer adds begin
     */
    MenuMerge(Map<Key, MenuNode> before, String firstArea, String ownPrefix) {
        this.before = before;
        this.result = new LinkedHashMap<>(before);
        this.firstArea = firstArea;
        this.ownPrefix = ownPrefix;
    }

    Map<Key, MenuNode> with(Collection<MenuValues> layer) {
        var values = new HashMap<Key, MenuValues>();
        layer.forEach(value -> values.put(new Key(value.kind(), value.code()), value));
        // From the top, so that each level finds its parents in place.
        for (MenuKind kind : MenuKind.values()) {
            values.values().stream().filter(value -> value.kind() == kind).forEach(value -> merged(value).ifPresent(node -> result.put(Key.of(node), node)));
        }
        return result;
    }

    private Optional<MenuNode> merged(MenuValues value) {
        var old = before.get(new Key(value.kind(), value.code()));
        return old == null ? added(value) : Optional.of(changed(value, old));
    }

    private MenuNode changed(MenuValues value, MenuNode old) {
        boolean moves = value.parentCode() != null && result.containsKey(new Key(value.kind().parent(), value.parentCode()));
        return new MenuNode(value.kind(), value.code(), moves ? value.parentCode() : old.parentCode(), or(value.name(), old.name()),
                both(old.names(), value.names()), or(value.icon(), old.icon()), or(value.sortOrder(), old.sortOrder()), or(value.hidden(), old.hidden()), old.alias());
    }

    private Optional<MenuNode> added(MenuValues value) {
        if (value.kind() == MenuKind.PROGRAM || !value.code().startsWith(ownPrefix) || value.name() == null) {
            return Optional.empty();
        }
        String parent = value.kind() == MenuKind.GROUP ? areaOf(value) : null;
        if (value.kind() == MenuKind.GROUP && parent == null) {
            return Optional.empty();
        }
        return Optional.of(new MenuNode(value.kind(), value.code(), parent, value.name(), both(Map.of(), value.names()), value.icon(), or(value.sortOrder(), 0), or(value.hidden(), false)));
    }

    /** The area of a group may be one of the standard that was deleted. It then stands in the first one, where it can be seen and moved. */
    private String areaOf(MenuValues group) {
        return group.parentCode() != null && result.containsKey(new Key(MenuKind.AREA, group.parentCode())) ? group.parentCode() : firstArea;
    }

    /** The names of the layer before, each language replaced that this layer has too. */
    private static Map<String, String> both(Map<String, String> before, Map<String, String> own) {
        if (own == null) {
            return before;
        }
        var names = new TreeMap<>(before);
        names.putAll(own);
        return Collections.unmodifiableMap(names);
    }

    private static <T> T or(T value, T otherwise) {
        return value == null ? otherwise : value;
    }
}
