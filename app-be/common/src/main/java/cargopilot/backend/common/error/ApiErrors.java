package cargopilot.backend.common.error;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.util.List;
import java.util.Locale;
import org.springframework.context.MessageSource;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.servlet.LocaleResolver;
import tools.jackson.databind.json.JsonMapper;

/** The only factory of refusal bodies, wherever in the application the refusal happens. */
@Component
public class ApiErrors {
    /** The code of the refusal, for the history of actions. */
    private static final String CODE = ApiErrors.class.getName() + ".code";

    private final MessageSource messages;
    private final LocaleResolver locales;
    private final JsonMapper json;

    ApiErrors(MessageSource messages, LocaleResolver locales, JsonMapper json) {
        this.messages = messages;
        this.locales = locales;
        this.json = json;
    }

    /** The code this request was refused with, or null when nobody refused it here. */
    public static String codeOf(HttpServletRequest request) {
        return (String) request.getAttribute(CODE);
    }

    public ApiError of(HttpServletRequest request, ErrorCode error, String detail) {
        return of(request, error.status(), error, detail, List.of());
    }

    public ApiError of(HttpServletRequest request, int status, ErrorCode error, String detail, List<FieldError> fields, Object... values) {
        request.setAttribute(CODE, error.code());
        Locale locale = locales.resolveLocale(request);
        return new ApiError(status, error.code(), messages.getMessage(error.messageKey(), values, locale), detail,
                fields.stream().map(field -> new ApiError.Field(field.name(), field.code(), text(field, locale))).toList());
    }

    /** For a refusal outside the controllers, such as in a security filter. */
    public void write(HttpServletRequest request, HttpServletResponse response, ErrorCode error, String detail) throws IOException {
        response.setStatus(error.status());
        response.setContentType(MediaType.APPLICATION_JSON_VALUE);
        response.getOutputStream().write(json.writeValueAsBytes(of(request, error, detail)));
    }

    private String text(FieldError field, Locale locale) {
        if (field.said() != null) {
            return field.said().in(locale);
        }
        String text = messages.getMessage(field.messageKey(), field.values().toArray(), null, locale);
        return text != null ? text : messages.getMessage("field." + FieldError.INVALID, null, locale);
    }
}
