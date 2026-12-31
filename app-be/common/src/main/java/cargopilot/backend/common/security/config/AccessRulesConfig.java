package cargopilot.backend.common.security.config;

import cargopilot.backend.common.security.AccessRule;
import cargopilot.backend.common.security.AccessRules;
import java.util.stream.Collectors;
import java.util.stream.Stream;
import org.springframework.beans.factory.SmartInitializingSingleton;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.boot.webmvc.error.ErrorController;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.mvc.method.annotation.RequestMappingHandlerMapping;

/** Reads the access rules, and stops the start when an API was added without deciding who may call it. */
@Configuration
class AccessRulesConfig {
    private static final String OUR_CODE = "cargopilot.backend.";

    @Bean
    AccessRules accessRules() {
        return AccessRules.load();
    }

    @Bean
    SmartInitializingSingleton accessRulesCheck(AccessRules rules, @Qualifier("requestMappingHandlerMapping") RequestMappingHandlerMapping mappings) {
        return () -> rules.mustMatch(mappings.getHandlerMethods().entrySet().stream()
                .filter(api -> api.getValue().getBeanType().getName().startsWith(OUR_CODE))
                // Reached by the server only: a caller who asks for it is refused like any address without a rule.
                .filter(api -> !ErrorController.class.isAssignableFrom(api.getValue().getBeanType()))
                .flatMap(api -> api.getKey().getPatternValues().stream()
                        // A mapping without a method answers to all of them. "ANY" has no rule, so it is refused here.
                        .flatMap(path -> api.getKey().getMethodsCondition().getMethods().isEmpty()
                                ? Stream.of(AccessRule.key("ANY", path))
                                : api.getKey().getMethodsCondition().getMethods().stream().map(method -> AccessRule.key(method.name(), path))))
                .collect(Collectors.toSet()));
    }
}
