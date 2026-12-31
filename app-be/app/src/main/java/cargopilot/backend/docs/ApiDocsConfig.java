package cargopilot.backend.docs;

import cargopilot.backend.common.web.RequestContext;
import io.swagger.v3.oas.models.Components;
import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.media.IntegerSchema;
import io.swagger.v3.oas.models.security.SecurityRequirement;
import io.swagger.v3.oas.models.security.SecurityScheme;
import java.time.Instant;
import org.springdoc.core.utils.SpringDocUtils;
import org.springframework.boot.autoconfigure.condition.ConditionalOnBooleanProperty;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Import;
import org.springframework.core.annotation.Order;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.web.SecurityFilterChain;

/** The Swagger page, one document per module (ADR 0018). Off unless a profile turns it on, and then open to everybody. */
@Configuration
@ConditionalOnBooleanProperty("springdoc.api-docs.enabled")
@Import(ModuleDocs.class)
class ApiDocsConfig {
    private static final String TOKEN = "accessToken";

    static {
        // Comes from the token, so it is not something a caller sends.
        SpringDocUtils.getConfig().addRequestWrapperToIgnore(RequestContext.class);
        // EpochModule reads and writes a moment as milliseconds.
        SpringDocUtils.getConfig().replaceWithSchema(Instant.class, new IntegerSchema().format("int64").description("Epoch milliseconds"));
    }

    @Bean
    OpenAPI openApi() {
        return new OpenAPI().info(new Info().title("Cargo Pilot"))
                .components(new Components().addSecuritySchemes(TOKEN,
                        new SecurityScheme().type(SecurityScheme.Type.HTTP).scheme("bearer").bearerFormat("JWT")))
                .addSecurityItem(new SecurityRequirement().addList(TOKEN));
    }

    /** Only the pages. The APIs they call keep their access rules. */
    @Bean
    @Order(1)
    SecurityFilterChain apiDocs(HttpSecurity http) throws Exception {
        return http.securityMatcher("/", "/swagger-ui.html", "/swagger-ui/**", "/v3/api-docs/**")
                .csrf(csrf -> csrf.disable())
                .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .authorizeHttpRequests(a -> a.requestMatchers(HttpMethod.GET).permitAll().anyRequest().denyAll())
                .build();
    }
}
