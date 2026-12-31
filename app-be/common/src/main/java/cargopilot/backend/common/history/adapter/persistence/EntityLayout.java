package cargopilot.backend.common.history.adapter.persistence;

import cargopilot.backend.common.history.NotInHistory;
import cargopilot.backend.common.history.RecordCode;
import cargopilot.backend.common.history.RecordRef;
import java.lang.annotation.Annotation;
import java.lang.reflect.Field;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import org.hibernate.persister.entity.EntityPersister;

/** Which properties of an entity are recorded, in the order in which Hibernate hands over their values. */
record EntityLayout(boolean recorded, String module, String entity, String[] names, boolean[] kept, int code) {
    private static final String CODE = "code";
    private static final Map<Class<?>, EntityLayout> KNOWN = new ConcurrentHashMap<>();

    static EntityLayout of(EntityPersister persister) {
        return KNOWN.computeIfAbsent(persister.getMappedClass(), type -> {
            String[] names = persister.getPropertyNames();
            var kept = new boolean[names.length];
            int code = -1;
            for (int i = 0; i < names.length; i++) {
                kept[i] = isRecorded(type, names[i]);
                if (names[i].equals(CODE) && code < 0 || isAnnotated(type, names[i], RecordCode.class)) {
                    code = i;
                }
            }
            return new EntityLayout(!type.isAnnotationPresent(NotInHistory.class), RecordRef.moduleOf(type), type.getSimpleName(), names, kept, code);
        });
    }

    boolean keeps(String property) {
        for (int i = 0; i < names.length; i++) {
            if (names[i].equals(property)) {
                return kept[i];
            }
        }
        throw new IllegalStateException("the history cannot find " + entity + "." + property + ": a list inside an embedded value is not supported yet");
    }

    String codeOf(Object[] state) {
        return code < 0 || state[code] == null ? null : state[code].toString();
    }

    static boolean isRecorded(Class<?> type, String property) {
        return !isAnnotated(type, property, NotInHistory.class);
    }

    private static boolean isAnnotated(Class<?> type, String property, Class<? extends Annotation> annotation) {
        for (Class<?> at = type; at != null; at = at.getSuperclass()) {
            for (Field field : at.getDeclaredFields()) {
                if (field.getName().equals(property)) {
                    return field.isAnnotationPresent(annotation);
                }
            }
        }
        return false;
    }
}
