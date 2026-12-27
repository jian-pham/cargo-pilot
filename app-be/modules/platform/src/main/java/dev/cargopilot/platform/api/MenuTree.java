package dev.cargopilot.platform.api;

import java.util.ArrayList;
import java.util.Collection;
import java.util.Collections;
import java.util.Comparator;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.TreeMap;

/**
 * A menu of areas, groups and programs, and the only place where its layers are put together: the product, then the standard, then
 * the company. The last one that says something wins. Whatever a layer holds, the result is a menu of three levels in which every
 * program has its place: what names an entry that is gone does not count.
 */
public final class MenuTree {
    private static final Comparator<MenuNode> BY_PLACE = Comparator.comparingInt(MenuNode::sortOrder).thenComparing(MenuNode::code);

    private record Key(MenuKind kind, String code) {}

    private final Map<Key, MenuNode> nodes;
    private final Map<Key, List<MenuNode>> children = new HashMap<>();
    private final List<MenuNode> inOrder = new ArrayList<>();
    private final Set<Key> needed = new HashSet<>();

    private MenuTree(Map<Key, MenuNode> nodes) {
        this.nodes = nodes;
        nodes.values().stream().filter(node -> node.kind() != MenuKind.AREA)
                .forEach(node -> children.computeIfAbsent(parentOf(node), parent -> new ArrayList<>()).add(node));
        children.values().forEach(siblings -> siblings.sort(BY_PLACE));
        nodes.values().stream().filter(node -> node.kind() == MenuKind.AREA).sorted(BY_PLACE).forEach(this::addWithChildren);
        nodes.values().stream().filter(node -> node.kind() == MenuKind.PROGRAM && NeededPrograms.contains(node.code()))
                .forEach(program -> withParents(program).forEach(node -> needed.add(keyOf(node))));
    }

    /** The menu of the product. Its own keys guarantee that each parent is there. */
    public static MenuTree of(Collection<MenuNode> product) {
        var nodes = new LinkedHashMap<Key, MenuNode>();
        product.forEach(node -> nodes.put(keyOf(node), node));
        return new MenuTree(nodes);
    }

    /**
     * This menu with the changes of the next layer.
     *
     * @param ownPrefix how the codes of areas and groups that this layer adds begin. Values for any other entry that this menu does
     *     not have are left out, such as those for a group of the standard that was deleted since
     */
    public MenuTree with(Collection<MenuValues> layer, String ownPrefix) {
        if (layer.isEmpty()) {
            return this;
        }
        var values = new HashMap<Key, MenuValues>();
        layer.forEach(value -> values.put(new Key(value.kind(), value.code()), value));
        var result = new LinkedHashMap<>(nodes);
        // From the top, so that each level finds its parents in place.
        for (MenuKind kind : MenuKind.values()) {
            values.values().stream().filter(value -> value.kind() == kind)
                    .forEach(value -> merged(value, ownPrefix, result).ifPresent(node -> result.put(keyOf(node), node)));
        }
        return new MenuTree(result);
    }

    private Optional<MenuNode> merged(MenuValues value, String ownPrefix, Map<Key, MenuNode> soFar) {
        var before = nodes.get(new Key(value.kind(), value.code()));
        if (before != null) {
            boolean moves = value.parentCode() != null && soFar.containsKey(new Key(value.kind().parent(), value.parentCode()));
            return Optional.of(new MenuNode(value.kind(), value.code(), moves ? value.parentCode() : before.parentCode(), or(value.name(), before.name()),
                    both(before.names(), value.names()), or(value.icon(), before.icon()), or(value.sortOrder(), before.sortOrder()), or(value.hidden(), before.hidden()), before.alias()));
        }
        if (value.kind() == MenuKind.PROGRAM || !value.code().startsWith(ownPrefix) || value.name() == null) {
            return Optional.empty();
        }
        String parent = null;
        if (value.kind() == MenuKind.GROUP) {
            // Its area may be one of the standard that was deleted. It then stands in the first one, where it can be seen and moved.
            parent = value.parentCode() != null && soFar.containsKey(new Key(MenuKind.AREA, value.parentCode())) ? value.parentCode()
                    : inOrder.isEmpty() ? null : inOrder.getFirst().code();
            if (parent == null) {
                return Optional.empty();
            }
        }
        return Optional.of(new MenuNode(value.kind(), value.code(), parent, value.name(), both(Map.of(), value.names()), value.icon(), or(value.sortOrder(), 0), or(value.hidden(), false)));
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

    private static Key keyOf(MenuNode node) {
        return new Key(node.kind(), node.code());
    }

    private static Key parentOf(MenuNode node) {
        return new Key(node.kind().parent(), node.parentCode());
    }

    private void addWithChildren(MenuNode node) {
        inOrder.add(node);
        childrenOf(node).forEach(this::addWithChildren);
    }

    private List<MenuNode> childrenOf(MenuNode node) {
        return children.getOrDefault(keyOf(node), List.of());
    }

    private List<MenuNode> withParents(MenuNode node) {
        var line = new ArrayList<MenuNode>();
        for (var next = node; next != null; next = next.kind() == MenuKind.AREA ? null : nodes.get(parentOf(next))) {
            line.add(next);
        }
        return line;
    }

    /** Every entry in the order of the menu, hidden ones too: an area, its first group, the programs of that group, and so on. */
    public List<MenuNode> inOrder() {
        return Collections.unmodifiableList(inOrder);
    }

    public Optional<MenuNode> find(MenuKind kind, String code) {
        return Optional.ofNullable(nodes.get(new Key(kind, code)));
    }

    /** The entry that holds this one, which is no area. */
    public MenuNode parent(MenuNode node) {
        return nodes.get(parentOf(node));
    }

    public boolean holdsSomething(MenuNode node) {
        return !childrenOf(node).isEmpty();
    }

    /** It is, or holds, a program without which nobody could undo a mistake. It is therefore never hidden, whatever a layer says. */
    public boolean isNeeded(MenuNode node) {
        return needed.contains(keyOf(node));
    }

    /** Whether this entry itself is hidden. */
    public boolean isHidden(MenuNode node) {
        return node.hidden() && !isNeeded(node);
    }

    /** Whether this entry is out of the menu: itself, or something that holds it, is hidden. */
    public boolean isOutOfSight(MenuNode node) {
        return withParents(node).stream().anyMatch(this::isHidden);
    }

    /** The needed programs that would be out of the menu if they could be. */
    Set<String> neededButHidden() {
        var codes = new HashSet<String>();
        nodes.values().stream().filter(node -> node.kind() == MenuKind.PROGRAM && NeededPrograms.contains(node.code()))
                .filter(node -> withParents(node).stream().anyMatch(MenuNode::hidden)).forEach(node -> codes.add(node.code()));
        return codes;
    }
}
