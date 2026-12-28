package dev.cargopilot.common.persistence;

import dev.cargopilot.common.paging.PageLimits;
import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;
import org.hibernate.annotations.AttributeBinderType;
import org.hibernate.binder.AttributeBinder;
import org.hibernate.boot.spi.MetadataBuildingContext;
import org.hibernate.mapping.Collection;
import org.hibernate.mapping.PersistentClass;
import org.hibernate.mapping.Property;

/** A collection that one query loads for a whole page of records. JPA has no word for it, and the domain names no other technology (ADR 0037). */
@Target(ElementType.FIELD)
@Retention(RetentionPolicy.RUNTIME)
@AttributeBinderType(binder = LoadedInBatches.Binder.class)
public @interface LoadedInBatches {
    class Binder implements AttributeBinder<LoadedInBatches> {
        @Override
        public void bind(LoadedInBatches annotation, MetadataBuildingContext context, PersistentClass entity, Property property) {
            ((Collection) property.getValue()).setBatchSize(PageLimits.MAX_SIZE);
        }
    }
}
