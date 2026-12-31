package cargopilot.backend.catalog.application.mapper;

import cargopilot.backend.catalog.domain.model.ConnectionFailure;
import org.springframework.context.MessageSource;
import org.springframework.context.i18n.LocaleContextHolder;
import org.springframework.stereotype.Component;

/** A reason is stored by its name and shown in the language of the caller. */
@Component
class FailureTexts {
    private final MessageSource messages;

    FailureTexts(MessageSource messages) {
        this.messages = messages;
    }

    String toText(ConnectionFailure reason) {
        return reason == null ? null : messages.getMessage(reason, LocaleContextHolder.getLocale());
    }
}
