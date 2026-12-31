package cargopilot.backend.platform.api;

import cargopilot.backend.common.error.FieldError;
import cargopilot.backend.common.error.Problem;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashSet;
import java.util.List;
import java.util.Objects;
import java.util.Set;
import java.util.function.BiFunction;
import java.util.stream.IntStream;

/** One save of a whole table of the menu. Every row counts for those after it, and one answer names every row that is wrong. */
final class MenuTableChange {
    private record Key(MenuKind kind, String code) {}

    private final MenuLayer before;
    private final BiFunction<MenuKind, String, Integer> versions;
    private final List<MenuValues> wanted = new ArrayList<>();
    private final List<FieldError> wrong = new ArrayList<>();
    private final List<FieldError> stale = new ArrayList<>();
    private final Set<Key> seen = new HashSet<>();
    /** With the rows so far. */
    private MenuLayer now;

    /** @param versions the version of what is stored for an entry, or null */
    MenuTableChange(MenuLayer before, BiFunction<MenuKind, String, Integer> versions) {
        this.before = before;
        this.versions = versions;
        this.now = before;
    }

    List<MenuValues> of(MenuChanges body) {
        for (int i = 0; i < body.added().size(); i++) {
            set("added[" + i + "]", body.added().get(i), true);
        }
        for (int i = 0; i < body.changed().size(); i++) {
            set("changed[" + i + "]", body.changed().get(i), false);
        }
        // A group before the area that holds it.
        var deleted = body.deleted();
        IntStream.range(0, deleted.size()).boxed().sorted(Comparator.comparing((Integer at) -> deleted.get(at).kind()).reversed())
                .forEach(at -> delete("deleted[" + at + "]", deleted.get(at)));
        if (!wrong.isEmpty()) {
            throw Problem.fields(wrong);
        }
        if (!stale.isEmpty()) {
            throw Problem.stale(stale);
        }
        return wanted;
    }

    private void set(String name, MenuRow row, boolean adds) {
        if (before.tree().find(row.kind(), row.code()).isPresent() == adds || !seen.add(new Key(row.kind(), row.code()))) {
            wrong.add(FieldError.of(name + ".code", adds ? FieldError.IN_USE : FieldError.INVALID));
        } else if (isCurrent(name, row.kind(), row.code(), row.version())) {
            try {
                var values = now.changed(row.kind(), row.code(), row.change());
                wanted.add(values);
                now = now.with(values);
            } catch (Problem refused) {
                wrong.addAll(refused.inRow(name, adds ? "code" : Boolean.TRUE.equals(row.hidden()) ? "hidden" : "parentCode"));
            }
        }
    }

    private void delete(String name, DeletedMenuRow row) {
        if (!before.isOwn(row.kind(), row.code()) || !seen.add(new Key(row.kind(), row.code()))) {
            wrong.add(FieldError.of(name + ".code", FieldError.INVALID));
        } else if (isCurrent(name, row.kind(), row.code(), row.version())) {
            try {
                now.requireRemovable(row.kind(), row.code());
                wanted.add(MenuValues.none(row.kind(), row.code()));
                now = now.without(row.kind(), row.code());
            } catch (Problem refused) {
                wrong.addAll(refused.inRow(name, "code"));
            }
        }
    }

    private boolean isCurrent(String name, MenuKind kind, String code, Integer sent) {
        boolean current = Objects.equals(sent, versions.apply(kind, code));
        if (!current) {
            stale.add(FieldError.of(name + ".version", FieldError.STALE));
        }
        return current;
    }
}
