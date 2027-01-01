package cargopilot.backend.common.saving.internal;

import cargopilot.backend.common.persistence.BaseEntity;
import cargopilot.backend.common.persistence.RecordStore;
import cargopilot.backend.common.saving.step.SaveSteps;
import cargopilot.backend.common.tenancy.TenantContext;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.List;
import java.util.Objects;
import java.util.Set;
import java.util.stream.Collectors;
import java.util.stream.Stream;

/**
 * One save that has begun on this thread and has not ended. A step may save another record, which may save another one: those are open inside each other.
 * A record that comes back is refused, and so is a chain that would never end because it always makes new records (ADR 0039). Saves one after another are no chain.
 */
public final class OpenSave implements AutoCloseable {
    private static final int DEEPEST = 5;
    /** The outermost first. */
    private static final ThreadLocal<Deque<OpenSave>> OPEN = ThreadLocal.withInitial(ArrayDeque::new);

    /** Each company has its own ids. */
    private final String tenant;
    private final String name;
    /** Says which kind of record it is: two classes of steps may save the same one. */
    private final RecordStore<?, Long> store;
    private final Set<Long> ids;
    private List<BaseEntity> made = List.of();

    private OpenSave(SaveSteps<?, ?, ?> steps, Set<Long> ids) {
        this.tenant = TenantContext.current();
        this.name = steps.name();
        this.store = steps.repository();
        this.ids = ids;
    }

    /** @param ids of the stored records. Before they are read, so that a circle is not taken for a change by somebody else */
    public static OpenSave enter(SaveSteps<?, ?, ?> steps, Set<Long> ids) {
        var save = new OpenSave(steps, ids);
        var outer = OPEN.get();
        for (Long id : ids) {
            if (outer.stream().anyMatch(one -> one.isSaving(save, id))) {
                String record = save.name + " " + id;
                throw new IllegalStateException(record + " is being saved already: " + chain(outer) + " -> " + record);
            }
        }
        if (outer.size() == DEEPEST) {
            throw new IllegalStateException("more than " + DEEPEST + " saves inside each other: " + chain(outer) + " -> " + save);
        }
        outer.addLast(save);
        return save;
    }

    /** What the caller sent is about this one. A save inside it belongs to a step, and no screen shows it. */
    public boolean isOutermost() {
        return OPEN.get().peekFirst() == this;
    }

    /** New records have no id until they are written, and are asked for it when a save inside this one begins. */
    public void makes(List<? extends SavingRecord<?>> savings) {
        made = savings.stream().filter(SavingRecord::added).<BaseEntity>map(SavingRecord::record).filter(Objects::nonNull).toList();
    }

    private boolean isSaving(OpenSave other, Long id) {
        return store == other.store && Objects.equals(tenant, other.tenant) && known().anyMatch(one -> one.equals(id));
    }

    private Stream<Long> known() {
        return Stream.concat(ids.stream(), made.stream().map(BaseEntity::getId)).filter(Objects::nonNull);
    }

    private static String chain(Deque<OpenSave> saves) {
        return saves.stream().map(OpenSave::toString).collect(Collectors.joining(" -> "));
    }

    @Override
    public String toString() {
        int rows = ids.size() + made.size();
        return rows > 1 ? rows + " rows of " + name : known().findFirst().map(id -> name + " " + id).orElse("new " + name);
    }

    /** Also when the save fails. Its thread answers others. */
    @Override
    public void close() {
        var open = OPEN.get();
        open.removeLast();
        if (open.isEmpty()) {
            OPEN.remove();
        }
    }
}
