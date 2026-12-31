package cargopilot.backend.docs;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.util.Set;
import java.util.TreeSet;
import java.util.regex.Pattern;
import org.springdoc.core.models.GroupedOpenApi;
import org.springframework.beans.factory.support.BeanDefinitionBuilder;
import org.springframework.beans.factory.support.BeanDefinitionRegistry;
import org.springframework.context.annotation.ImportBeanDefinitionRegistrar;
import org.springframework.core.io.support.PathMatchingResourcePatternResolver;
import org.springframework.core.type.AnnotationMetadata;

/**
 * One document for each package cargopilot.backend.{module}.adapter.in.web. Registered this early because springdoc looks
 * for documents while the bean definitions are read, before any bean exists.
 */
class ModuleDocs implements ImportBeanDefinitionRegistrar {
    private static final Pattern MODULE = Pattern.compile("cargopilot/backend/([^/]+)/adapter/in/web/[^/]+$");

    @Override
    public void registerBeanDefinitions(AnnotationMetadata importer, BeanDefinitionRegistry registry) {
        for (String module : modules()) {
            registry.registerBeanDefinition(module + "ApiDocs", BeanDefinitionBuilder.genericBeanDefinition(GroupedOpenApi.class,
                    () -> GroupedOpenApi.builder().group(module).packagesToScan("cargopilot.backend." + module + ".adapter.in.web").build())
                    .getBeanDefinition());
        }
    }

    private static Set<String> modules() {
        try {
            var modules = new TreeSet<String>();
            for (var type : new PathMatchingResourcePatternResolver().getResources("classpath*:cargopilot/backend/*/adapter/in/web/*.class")) {
                var found = MODULE.matcher(type.getURL().getPath());
                if (found.find()) {
                    modules.add(found.group(1));
                }
            }
            return modules;
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }
}
