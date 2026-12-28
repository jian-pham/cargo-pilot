package dev.cargopilot.common.history.adapter.persistence;

import dev.cargopilot.common.history.NotInHistory;
import dev.cargopilot.common.persistence.BaseEntity;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.OffsetDateTime;
import java.time.ZonedDateTime;
import java.util.ArrayList;
import java.util.Collection;
import java.util.List;
import java.util.Map;
import org.hibernate.Hibernate;
import org.hibernate.collection.spi.PersistentCollection;
import org.hibernate.engine.spi.SharedSessionContractImplementor;
import org.hibernate.proxy.HibernateProxy;
import org.hibernate.type.ComponentType;
import org.hibernate.type.Type;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.node.JsonNodeFactory;

/** Values of entities as the history keeps them. */
public final class HistoryValues {
    /** A moment is an object with this one field, so that a reader can tell it from a number and show it on a clock. */
    public static final String EPOCH = "epoch";
    private static final JsonNodeFactory JSON = JsonNodeFactory.instance;

    private HistoryValues() {}

    static JsonNode of(Object value, Type type, SharedSessionContractImplementor session) {
        if (value != null && type instanceof ComponentType component) {
            var parts = JSON.objectNode();
            var names = component.getPropertyNames();
            var values = component.getPropertyValues(value, session);
            for (int i = 0; i < names.length; i++) {
                if (EntityLayout.isRecorded(value.getClass(), names[i])) {
                    parts.set(names[i], of(values[i], component.getSubtypes()[i], session));
                }
            }
            return parts;
        }
        return switch (value) {
            case null -> JSON.nullNode();
            case BaseEntity other -> JSON.numberNode(idOf(other));
            case Boolean flag -> JSON.booleanNode(flag);
            case Integer number -> JSON.numberNode(number);
            case Long number -> JSON.numberNode(number);
            case Short number -> JSON.numberNode(number);
            case BigDecimal number -> JSON.numberNode(number);
            case Instant moment -> moment(moment);
            case OffsetDateTime moment -> moment(moment.toInstant());
            case ZonedDateTime moment -> moment(moment.toInstant());
            case Enum<?> constant -> JSON.stringNode(constant.name());
            // Kept as JSON inside the record, such as the lines of a bill.
            case Collection<?> values -> {
                var all = JSON.arrayNode();
                values.forEach(one -> all.add(of(one, null, session)));
                yield all;
            }
            case Record parts -> partsOf(parts, session);
            case Object other when other.getClass().isArray() -> throw new IllegalStateException(
                    "the history cannot show an array: put @NotInHistory on the field, or teach HistoryValues");
            default -> JSON.stringNode(value.toString());
        };
    }

    private static JsonNode partsOf(Record record, SharedSessionContractImplementor session) {
        var parts = JSON.objectNode();
        for (var part : record.getClass().getRecordComponents()) {
            if (EntityLayout.isRecorded(record.getClass(), part.getName())) {
                try {
                    parts.set(part.getName(), of(part.getAccessor().invoke(record), null, session));
                } catch (ReflectiveOperationException e) {
                    throw new IllegalStateException("the history cannot read " + part + " of " + record.getClass().getName(), e);
                }
            }
        }
        return parts;
    }

    private static JsonNode moment(Instant moment) {
        return JSON.objectNode().put(EPOCH, moment.toEpochMilli());
    }

    /** Without loading a record that nobody has read yet. */
    private static Long idOf(BaseEntity record) {
        var proxy = HibernateProxy.extractLazyInitializer(record);
        return proxy == null ? record.getId() : (Long) proxy.getInternalIdentifier();
    }

    /** What the collection holds now. */
    static List<JsonNode> now(PersistentCollection<?> collection, Type element, SharedSessionContractImplementor session) {
        return members(collection, element, session);
    }

    /** What it held when it was read. Hibernate keeps a set as a map of its members. */
    static List<JsonNode> before(PersistentCollection<?> collection, Type element, SharedSessionContractImplementor session) {
        Object stored = collection.getStoredSnapshot();
        return members(stored instanceof Map<?, ?> map && !(collection instanceof Map) ? map.keySet() : stored, element, session);
    }

    private static List<JsonNode> members(Object collection, Type element, SharedSessionContractImplementor session) {
        if (collection == null) {
            return List.of();
        }
        if (!(collection instanceof Collection<?> values)) {
            throw new IllegalStateException("the history cannot show a " + collection.getClass().getSimpleName() + ": put @NotInHistory on the field, or teach HistoryValues");
        }
        var members = new ArrayList<JsonNode>();
        for (Object value : values) {
            members.add(value instanceof BaseEntity record ? named(record, session) : of(value, element, session));
        }
        return members;
    }

    /** A record in a list, such as a role of a user, by the code people know. By its number when it is not loaded. */
    private static JsonNode named(BaseEntity record, SharedSessionContractImplementor session) {
        if (!Hibernate.isInitialized(record)) {
            return JSON.numberNode(idOf(record));
        }
        var loaded = Hibernate.unproxy(record);
        var persister = session.getEntityPersister(null, loaded);
        String code = EntityLayout.of(persister).codeOf(persister.getValues(loaded));
        return code == null ? JSON.numberNode(idOf(record)) : JSON.stringNode(code);
    }
}
