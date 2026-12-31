package cargopilot.backend.common.web;

import jakarta.servlet.http.HttpServletRequest;
import java.util.List;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.MethodParameter;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.web.bind.support.WebDataBinderFactory;
import org.springframework.web.context.request.NativeWebRequest;
import org.springframework.web.method.support.HandlerMethodArgumentResolver;
import org.springframework.web.method.support.ModelAndViewContainer;
import org.springframework.web.servlet.LocaleResolver;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

/** Lets any controller method declare a {@link RequestContext} parameter. */
@Configuration
class RequestContextConfig implements WebMvcConfigurer {
    private final LocaleResolver locales;

    RequestContextConfig(LocaleResolver locales) {
        this.locales = locales;
    }

    @Override
    public void addArgumentResolvers(List<HandlerMethodArgumentResolver> resolvers) {
        resolvers.add(new Resolver(locales));
    }

    private record Resolver(LocaleResolver locales) implements HandlerMethodArgumentResolver {
        @Override
        public boolean supportsParameter(MethodParameter parameter) {
            return parameter.getParameterType() == RequestContext.class;
        }

        @Override
        public Object resolveArgument(MethodParameter parameter, ModelAndViewContainer container, NativeWebRequest request, WebDataBinderFactory binders) {
            if (request.getUserPrincipal() instanceof JwtAuthenticationToken token) {
                return RequestContext.of(token, locales.resolveLocale(request.getNativeRequest(HttpServletRequest.class)));
            }
            throw new IllegalStateException("a public path has no RequestContext");
        }
    }
}
